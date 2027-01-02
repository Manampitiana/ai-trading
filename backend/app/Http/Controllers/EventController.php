<?php

namespace App\Http\Controllers;

use App\Models\EconomicEvent;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class EventController extends Controller
{
    public function index(Request $request)
    {
        return EconomicEvent::where('user_id', $request->user()->id)
            ->where('event_time', '>=', now()->subHour())
            ->orderBy('event_time')
            ->get();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:100'],
            'currency' => ['required', 'alpha', 'size:3'],
            'event_time' => ['required', 'date'],
        ]);

        return EconomicEvent::create([
            'user_id' => $request->user()->id,
            'title' => $data['title'],
            'currency' => strtoupper($data['currency']),
            'event_time' => Carbon::parse($data['event_time'])->utc(),
        ]);
    }

    public function destroy(Request $request, EconomicEvent $event)
    {
        abort_unless($event->user_id === $request->user()->id, 404);
        $event->delete();

        return response()->noContent();
    }
}
