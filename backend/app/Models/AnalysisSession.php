<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class AnalysisSession extends Model
{
    use HasUuids;

    protected $fillable = ['user_id', 'asset_id', 'strategies'];

    protected function casts(): array
    {
        return ['strategies' => 'array', 'quality' => 'array'];
    }

    public function asset()
    {
        return $this->belongsTo(Asset::class);
    }

    public function inputs()
    {
        return $this->hasMany(AnalysisInput::class, 'analysis_id')->orderBy('id');
    }
}
