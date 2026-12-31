<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JournalTrade extends Model
{
    protected $fillable = ['user_id', 'symbol', 'mode', 'direction', 'entry', 'stop_loss', 'exit_price', 'notes'];

    protected $appends = ['r'];

    protected function casts(): array
    {
        return ['entry' => 'float', 'stop_loss' => 'float', 'exit_price' => 'float'];
    }

    /** Résultat en multiples du risque initial (hors frais). */
    public function getRAttribute(): ?float
    {
        $risk = abs($this->entry - $this->stop_loss);
        if ($this->exit_price === null || $risk == 0) {
            return null;
        }
        $sign = $this->direction === 'BUY' ? 1 : -1;

        return round(($this->exit_price - $this->entry) * $sign / $risk, 2);
    }
}
