<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class UserManagementController extends Controller {
    
   public function users_index(): Response {

       return Inertia::render('Users', ['message' => 'Hi madapaker']);
   }
}
