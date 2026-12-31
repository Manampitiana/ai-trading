<?php

namespace Tests\Feature;

use App\Jobs\CheckQuality;
use App\Models\AnalysisSession;
use App\Models\JournalTrade;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SecurityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        Queue::fake();
    }

    private function user(string $email): User
    {
        return User::create(['name' => 'Test', 'email' => $email, 'password' => 'secret-password']);
    }

    private function upload(array $override = [])
    {
        return $this->post('/api/analyses', array_merge([
            'image' => UploadedFile::fake()->image('chart.png', 1280, 720),
            'symbol' => 'xauusd',
            'timeframe' => 'M15',
            'strategies' => ['Price Action'],
        ], $override), ['Accept' => 'application/json']);
    }

    public function test_sans_connexion_tout_est_refuse(): void
    {
        $this->getJson('/api/analyses')->assertUnauthorized();
        $this->getJson('/api/journal-trades')->assertUnauthorized();
    }

    public function test_un_mauvais_mot_de_passe_est_refuse(): void
    {
        $this->user('a@example.com');

        $this->postJson('/api/auth/login', ['email' => 'a@example.com', 'password' => 'faux'])
            ->assertUnprocessable();
    }

    public function test_un_fichier_non_image_est_refuse(): void
    {
        Sanctum::actingAs($this->user('a@example.com'));

        $this->upload(['image' => UploadedFile::fake()->create('script.php', 10)])
            ->assertJsonValidationErrors('image');
        $this->assertSame(0, AnalysisSession::count());
    }

    public function test_une_capture_valide_est_mise_en_file(): void
    {
        Sanctum::actingAs($this->user('a@example.com'));

        $this->upload()->assertCreated()->assertJsonPath('asset.symbol', 'XAUUSD');
        Queue::assertPushed(CheckQuality::class);
    }

    public function test_un_autre_compte_ne_voit_ni_ne_supprime_une_analyse(): void
    {
        Sanctum::actingAs($this->user('a@example.com'));
        $id = $this->upload()->json('id');
        $path = AnalysisSession::findOrFail($id)->inputs()->first()->file_path;
        Storage::disk('local')->put(dirname($path).'/annotated.png', 'image');
        $this->get("/api/analyses/{$id}/annotated-image")->assertOk();

        Sanctum::actingAs($this->user('b@example.com'));
        $this->getJson('/api/analyses')->assertExactJson([]);
        $this->getJson("/api/analyses/{$id}/annotated-image")->assertNotFound();
        $this->deleteJson("/api/analyses/{$id}")->assertNotFound();
        Storage::disk('local')->assertExists($path);
    }

    public function test_un_autre_compte_ne_touche_pas_au_journal(): void
    {
        Sanctum::actingAs($this->user('a@example.com'));
        $id = $this->postJson('/api/journal-trades', [
            'symbol' => 'XAUUSD', 'mode' => 'paper', 'direction' => 'BUY', 'entry' => 100, 'stop_loss' => 90,
        ])->assertCreated()->json('id');

        Sanctum::actingAs($this->user('b@example.com'));
        $this->patchJson("/api/journal-trades/{$id}", ['exit_price' => 120])->assertNotFound();
        $this->deleteJson("/api/journal-trades/{$id}")->assertNotFound();
        $this->assertNull(JournalTrade::findOrFail($id)->exit_price);
    }

    public function test_le_journal_calcule_R_et_refuse_un_SL_du_mauvais_cote(): void
    {
        Sanctum::actingAs($this->user('a@example.com'));
        $trade = ['symbol' => 'XAUUSD', 'mode' => 'paper', 'direction' => 'BUY', 'entry' => 100];

        $this->postJson('/api/journal-trades', [...$trade, 'stop_loss' => 110])
            ->assertJsonValidationErrors('stop_loss');

        $id = $this->postJson('/api/journal-trades', [...$trade, 'stop_loss' => 90])->json('id');
        $this->patchJson("/api/journal-trades/{$id}", ['exit_price' => 120])->assertOk();
        $this->assertSame(2.0, JournalTrade::findOrFail($id)->r);
    }
}
