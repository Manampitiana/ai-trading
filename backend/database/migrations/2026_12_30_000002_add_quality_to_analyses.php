<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('analysis_sessions', fn (Blueprint $table) => $table->json('quality')->nullable());
    }

    public function down(): void
    {
        Schema::table('analysis_sessions', fn (Blueprint $table) => $table->dropColumn('quality'));
    }
};
