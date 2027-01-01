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

        $result = $this->read($path);

        $png = $result['annotated_png'] ?? null;
        unset($result['annotated_png']);
        $result['annotated'] = (bool) $png;
        if ($png) {
            Storage::disk('local')->put(dirname($path).'/annotated.png', base64_decode($png));
        }

        $decision = $this->withContext($result, $this->decision($result));

        $this->analysis->forceFill([
            'status' => 'checked',
            'decision' => $decision,
            'quality' => $result,
        ])->save();
    }

    private function read(string $path): array
    {
        return Http::withHeaders(['X-Api-Key' => config('ai.key')])
            ->timeout(60)
            ->attach(str_ends_with($path, '.csv') ? 'file' : 'image', Storage::disk('local')->get($path), basename($path))
            ->post(config('ai.url').(str_ends_with($path, '.csv') ? '/ohlc' : '/quality'), ['strategies' => implode(',', $this->analysis->strategies)])
            ->throw()
            ->json();
    }

    /** Compare le setup à la capture de contexte (H4 ou H1), si elle est fournie. */
    private function withContext(array &$result, string $decision): string
    {
        $input = $this->analysis->inputs()->skip(1)->take(1)->first();
        if (! $input) {
            return $decision;
        }

        $context = $this->read($input->file_path);
        $png = $context['annotated_png'] ?? null;
        if ($png) {
            Storage::disk('local')->put(dirname($input->file_path).'/context.png', base64_decode($png));
        }
        $events = $context['structure']['events'] ?? [];
        $direction = $events ? end($events)['direction'] : null;
        $read = $context['ocr']['timeframe'] ?? null;
        if ($read && $read !== $input->timeframe) {
            $direction = null;
        }
        $result['context'] = ['timeframe' => $input->timeframe, 'direction' => $direction, 'annotated' => (bool) $png];

        $wanted = ['BUY' => 'bullish', 'SELL' => 'bearish'][$decision] ?? null;
        if (! $wanted || $direction === $wanted) {
            return $decision;
        }

        unset($result['structure']['decision']['setup']);
        $result['structure']['decision']['reasons'] = [$direction
            ? "Conflit : le contexte {$input->timeframe} va à l’opposé du setup."
            : "Contexte {$input->timeframe} illisible : setup non confirmé."];

        return $direction ? 'WAIT' : 'INCOMPLETE';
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
