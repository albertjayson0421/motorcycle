#!/bin/sh
# Prepares the app before Apache starts. Any other command runs as it is.
set -e

if [ "$1" = "apache2-foreground" ]; then
    # vendor/ is a Docker volume, so it can be older than composer.lock.
    if ! cmp -s composer.lock vendor/.installed.lock; then
        composer install --no-interaction --no-progress --prefer-dist
        cp composer.lock vendor/.installed.lock
    fi

    php yii migrate/up --interactive=0

    if [ "$SEED_DEMO_DATA" = "1" ]; then
        php yii seed
    fi
fi

exec "$@"
