<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $email = env('SEED_EMAIL');
        $password = env('SEED_PASSWORD');

        if (! $email || ! $password) {
            throw new RuntimeException('Ajoutez SEED_EMAIL et SEED_PASSWORD dans .env');
        }

        User::updateOrCreate(['email' => $email], ['name' => 'Admin', 'password' => $password]);
    }
}
