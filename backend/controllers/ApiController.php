<?php

declare(strict_types=1);

namespace app\controllers;

use app\components\ApiException;
use app\models\User;
use Yii;
use yii\base\Model;
use yii\data\ActiveDataProvider;
use yii\db\ActiveQuery;
use yii\db\ActiveRecord;
use yii\db\IntegrityException;
use yii\filters\AccessControl;
use yii\filters\auth\HttpBearerAuth;
use yii\filters\Cors;
use yii\rest\Controller;
use yii\rest\Serializer;
use yii\web\BadRequestHttpException;

/**
 * What every API controller has in common: who may do what, reading requests, and lists in pages.
 */
abstract class ApiController extends Controller
{
    protected const EVERYONE = ['?', '@'];
    protected const SIGNED_IN = ['@'];
    protected const STAFF = [User::ROLE_AGENT, User::ROLE_ADMIN];
    protected const ADMIN = [User::ROLE_ADMIN];

    public $serializer = ['class' => Serializer::class, 'collectionEnvelope' => 'items'];

    /**
     * Who may use each action. An action that isn't listed here is closed to everyone.
     * @return array<string, string[]> action id => roles
     */
    abstract protected function access(): array;

    public function behaviors(): array
    {
        $access = $this->access();
        $open = array_keys(array_filter($access, static fn(array $roles): bool => in_array('?', $roles, true)));

        return [
            // Lets the API documentation page, which runs on another port, send requests.
            'cors' => [
                'class' => Cors::class,
                'cors' => [
                    'Origin' => Yii::$app->params['corsOrigins'],
                    'Access-Control-Request-Method' => ['GET', 'POST', 'PATCH'],
                    'Access-Control-Request-Headers' => ['Authorization', 'Content-Type'],
                ],
            ],
            'authenticator' => [
                'class' => HttpBearerAuth::class,
                // No token is fine where everyone may enter. A token that stopped working never is: the 401 tells
                // the app that its session is over.
                'optional' => Yii::$app->request->headers->has('Authorization') ? [] : $open,
            ],
            'access' => [
                'class' => AccessControl::class,
                'rules' => array_map(
                    static fn(string $action, array $roles): array => ['allow' => true, 'actions' => [$action], 'roles' => $roles],
                    array_keys($access),
                    $access,
                ),
            ],
        ];
    }

    /** The signed-in person, or null for a visitor. */
    protected function viewer(): ?User
    {
        $person = Yii::$app->user->identity;

        return $person instanceof User ? $person : null;
    }

    /** The signed-in person, in actions that visitors can't reach. */
    protected function me(): User
    {
        return $this->viewer() ?? throw new \LogicException('This action must not be open to visitors.');
    }

    /**
     * Copies the JSON body into a model. Only the fields that its rules allow are taken over.
     * @template T of Model
     * @param T $model
     * @return T
     */
    protected function fill(Model $model): Model
    {
        $body = Yii::$app->request->getBodyParams();
        if (!is_array($body)) {
            throw new BadRequestHttpException('The request body must be a JSON object.');
        }

        return $this->copy($body, $model);
    }

    /**
     * Copies the query string into a model and checks it.
     * @template T of Model
     * @param T $model
     * @return T
     */
    protected function search(Model $model): Model
    {
        return $this->valid($this->copy(Yii::$app->request->getQueryParams(), $model));
    }

    /**
     * Answers with a 422 if the model has problems.
     * @template T of Model
     * @param T $model
     * @return T
     */
    protected function valid(Model $model): Model
    {
        return $model->validate() ? $model : throw ApiException::invalid($model->getErrors());
    }

    /**
     * Copies what someone sent into a model, unless it holds a character that can't be right.
     * @template T of Model
     * @param T $model
     * @return T
     */
    private function copy(array $input, Model $model): Model
    {
        $model->setAttributes($input);
        // Nobody types a NUL character, and PHP's own functions for dates and passwords stop with an error when they meet one.
        $odd = array_filter(
            $model->getAttributes($model->safeAttributes()),
            static fn(mixed $value): bool => is_string($value) && str_contains($value, "\0"),
        );

        return $odd === [] ? $model : throw ApiException::invalid(
            array_map(static fn(): array => ['This contains a character that is not allowed.'], $odd),
        );
    }

    /**
     * Saves a record, or answers with a 422 that says what is wrong with it.
     */
    protected function save(ActiveRecord $record): void
    {
        try {
            $saved = $record->save();
        } catch (IntegrityException $e) {
            // Someone saved the same email or plate number after we checked it. Checking again finds the problem.
            $saved = false;
            if ($record->validate()) {
                throw $e;
            }
        }
        if (!$saved) {
            throw ApiException::invalid($record->getErrors());
        }
        // Loads what the database filled in, such as created_at.
        $record->refresh();
    }

    /**
     * One page of a list, in the shape that all lists share: items, _links and _meta.
     * @param callable $present turns one record into JSON
     */
    protected function page(ActiveQuery $query, callable $present): ActiveDataProvider
    {
        $page = new ActiveDataProvider([
            'query' => $query,
            'pagination' => ['defaultPageSize' => 20, 'pageSizeLimit' => [1, 50]],
            'sort' => false,
        ]);
        $page->setModels(array_map($present, $page->getModels()));

        return $page;
    }
}
