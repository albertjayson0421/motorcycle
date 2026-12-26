<?php

declare(strict_types=1);

namespace app\presenters;

use app\models\User;

final class UserPresenter extends Presenter
{
    /** The signed-in person themselves. */
    public function account(User $user): array
    {
        return [
            'id' => $user->id,
            'role' => $user->role,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
        ];
    }

    /**
     * The answer to signing in.
     * @param array{token: string, expires_at: string} $issued
     */
    public function session(User $user, array $issued): array
    {
        return [
            'token' => $issued['token'],
            'expires_at' => $this->time($issued['expires_at']),
            'user' => $this->account($user),
        ];
    }

    /** A client, as staff see them. */
    public function client(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'can_sign_in' => $user->password_hash !== null,
            'created_at' => $this->time($user->created_at),
        ];
    }

    /** An agent, as admins see them. */
    public function agent(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'status' => $user->status,
            'handover_count' => (int) ($user->handoverTotal['total'] ?? 0),
            'created_at' => $this->time($user->created_at),
        ];
    }
}
