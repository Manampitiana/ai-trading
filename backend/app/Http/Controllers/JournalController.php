<?php

namespace App\Http\Controllers;

use App\Models\JournalTrade;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class JournalController extends Controller
{
    public function index(Request $request)
    {
        return JournalTrade::where('user_id', $request->user()->id)->latest()->get();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'symbol' => ['required', 'string', 'max:20'],
            'mode' => ['required', 'in:paper,reel'],
            'direction' => ['required', 'in:BUY,SELL'],
            'entry' => ['required', 'numeric', 'gt:0'],
            'stop_loss' => ['required', 'numeric', 'gt:0'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $wrongSide = $data['direction'] === 'BUY'
            ? $data['stop_loss'] >= $data['entry']
            : $data['stop_loss'] <= $data['entry'];
        if ($wrongSide) {
            throw ValidationException::withMessages(['stop_loss' => 'Le SL est du mauvais côté de l’entrée.']);
        }

        return JournalTrade::create([...$data, 'user_id' => $request->user()->id]);
    }

    public function destroy(Request $request, JournalTrade $trade)
    {
        abort_unless($trade->user_id === $request->user()->id, 404);
        $trade->delete();

        return response()->noContent();
    }

    public function close(Request $request, JournalTrade $trade)
    {
        abort_unless($trade->user_id === $request->user()->id, 404);
        $trade->update($request->validate(['exit_price' => ['required', 'numeric', 'gt:0']]));

        return $trade;
    }
}
