<?php

namespace App\Http\Controllers;

use App\Jobs\CheckQuality;
use App\Models\AnalysisSession;
use App\Models\Asset;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class AnalysisController extends Controller
{
    public function index(Request $request)
    {
        return AnalysisSession::with(['asset', 'inputs'])
            ->where('user_id', $request->user()->id)
            ->latest()
            ->limit(50)
            ->get();
    }

    public function annotated(Request $request, AnalysisSession $analysis)
    {
        abort_unless($analysis->user_id === $request->user()->id, 404);
        $path = dirname($analysis->inputs()->firstOrFail()->file_path).($request->query('type') === 'context' ? '/context.png' : '/annotated.png');
        abort_unless(Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path);
    }

    public function destroy(Request $request, AnalysisSession $analysis)
    {
        abort_unless($analysis->user_id === $request->user()->id, 404);
        Storage::disk('local')->deleteDirectory('analyses/'.$analysis->id);
        $analysis->delete();

        return response()->noContent();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'csv' => ['nullable', 'file', 'extensions:csv', 'max:10240'],
            'image' => ['required_without:csv', 'image', 'mimes:png,jpg,jpeg,webp', 'max:10240'],
            'symbol' => ['required', 'string', 'max:20', 'regex:/^[A-Za-z0-9.\/_-]+$/'],
            'timeframe' => ['required', 'in:H4,H1,M15,M5'],
            'context_image' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:10240'],
            'context_timeframe' => ['required_with:context_image', 'in:H4,H1,M15', 'different:timeframe'],
            'strategies' => ['required', 'array', 'min:1'],
            'strategies.*' => ['string', 'max:50'],
        ]);

        $analysis = DB::transaction(function () use ($request, $data) {
            $asset = Asset::firstOrCreate(['symbol' => strtoupper($data['symbol'])]);
            $analysis = AnalysisSession::create([
                'user_id' => $request->user()->id,
                'asset_id' => $asset->id,
                'strategies' => $data['strategies'],
            ]);
            $csv = $request->file('csv');
            $analysis->inputs()->create([
                'timeframe' => $data['timeframe'],
                'input_type' => $csv ? 'ohlc' : 'screenshot',
                'file_path' => $csv
                    ? $csv->storeAs('analyses/'.$analysis->id, 'data.csv', 'local')
                    : $request->file('image')->store('analyses/'.$analysis->id, 'local'),
            ]);

            if ($request->hasFile('context_image')) {
                $analysis->inputs()->create([
                    'timeframe' => $data['context_timeframe'],
                    'input_type' => 'screenshot',
                    'file_path' => $request->file('context_image')->store('analyses/'.$analysis->id, 'local'),
                ]);
            }

            return $analysis;
        });

        $analysis->forceFill(['status' => 'queued'])->save();
        CheckQuality::dispatch($analysis);

        return response()->json($analysis->load(['asset', 'inputs']), 201);
    }
}
