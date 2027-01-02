<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EconomicEvent extends Model
{
    protected $fillable = ['user_id', 'title', 'currency', 'event_time'];

    protected function casts(): array
    {
        return ['event_time' => 'datetime'];
    }
}
