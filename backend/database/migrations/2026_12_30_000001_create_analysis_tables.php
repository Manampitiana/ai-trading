<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assets', function (Blueprint $table) {
            $table->id();
            $table->string('symbol', 20)->unique();
            $table->string('market_type', 20)->nullable();
            $table->timestamps();
        });

        Schema::create('analysis_sessions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('asset_id')->constrained();
            $table->string('mode', 20)->default('quick');
            $table->string('status', 20)->default('draft');
            $table->string('decision', 20)->nullable();
            $table->json('strategies');
            $table->timestamps();
        });

        Schema::create('analysis_inputs', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('analysis_id')->constrained('analysis_sessions')->cascadeOnDelete();
            $table->string('timeframe', 5);
            $table->string('input_type', 20);
            $table->string('file_path');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('analysis_inputs');
        Schema::dropIfExists('analysis_sessions');
        Schema::dropIfExists('assets');
    }
};
