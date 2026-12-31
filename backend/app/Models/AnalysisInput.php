<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AnalysisInput extends Model
{
    protected $fillable = ['timeframe', 'input_type', 'file_path'];

    protected $hidden = ['file_path'];
}
