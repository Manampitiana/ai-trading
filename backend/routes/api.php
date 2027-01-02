<?php

use App\Http\Controllers\AnalysisController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\EventController;
use App\Http\Controllers\JournalController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', fn (Request $request) => $request->user());
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/economic-events', [EventController::class, 'index']);
    Route::post('/economic-events', [EventController::class, 'store']);
    Route::delete('/economic-events/{event}', [EventController::class, 'destroy']);
    Route::put('/auth/password', [AuthController::class, 'password'])->middleware('throttle:5,1');
    Route::get('/journal-trades', [JournalController::class, 'index']);
    Route::post('/journal-trades', [JournalController::class, 'store']);
    Route::patch('/journal-trades/{trade}', [JournalController::class, 'close']);
    Route::get('/analyses', [AnalysisController::class, 'index']);
    Route::post('/analyses', [AnalysisController::class, 'store']);
    Route::delete('/analyses/{analysis}', [AnalysisController::class, 'destroy']);
    Route::delete('/journal-trades/{trade}', [JournalController::class, 'destroy']);
    Route::get('/analyses/{analysis}/annotated-image', [AnalysisController::class, 'annotated']);
});
