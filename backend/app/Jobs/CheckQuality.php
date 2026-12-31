<?php

namespace App\Jobs;

use App\Models\AnalysisSession;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

class CheckQuality implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $backoff = 10;

    public function __construct(public AnalysisSession $analysis) {}

    public function handle(): void
    {
        $this->analysis->forceFill(['status' => 'processing'])->save();
        $path = $this->analysis->inputs()->firstOrFail()->file_path;

        $result = Http::withHeaders(['X-Api-Key' => config('ai.key')])
            ->timeout(30)
            ->attach('image', Storage::disk('local')->get($path), basename($path))
            ->post(config('ai.url').'/quality')
            ->throw()
            ->json();

        $png = $result['annotated_png'] ?? null;
        unset($result['annotated_png']);
        $result['annotated'] = (bool) $png;
        if ($png) {
            Storage::disk('local')->put(dirname($path).'/annotated.png', base64_decode($png));
        }

        $this->analysis->forceFill([
            'status' => 'checked',
            'decision' => $this->decision($result),
            'quality' => $result,
        ])->save();
    }

    private function decision(array &$result): string
    {
        $read = $result['ocr']['timeframe'] ?? null;
        if ($read && $read !== $this->analysis->inputs()->value('timeframe')) {
            $result['issues'][] = 'Le timeframe lu diffère du timeframe choisi.';
            unset($result['structure']['decision']['setup']);

            return 'INCOMPLETE';
        }

        return $result['structure']['decision']['decision'] ?? 'INCOMPLETE';
    }

    public function failed(): void
    {
        $this->analysis->forceFill(['status' => 'failed'])->save();
    }
}
