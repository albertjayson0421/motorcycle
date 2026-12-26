<?php

declare(strict_types=1);

use app\models\Motorcycle;

// Demo fleet. "odometer_km" is the reading before the demo rentals in rentals.php are added.
return [
    [
        'plate_number' => 'MR-1001', 'brand' => 'Honda', 'model' => 'Click125', 'year' => 2024, 'category' => 'scooter',
        'engine_cc' => 125, 'daily_rate' => '18.00', 'odometer_km' => 6240, 'image_url' => '/images/motorcycles/honda-click125.webp',
        'description' => 'Light, easy to park and very cheap to run. A good first choice for the city.',
    ],
    [
        'plate_number' => 'MR-1002', 'brand' => 'Yamaha', 'model' => 'NMAX', 'year' => 2023, 'category' => 'scooter',
        'engine_cc' => 155, 'daily_rate' => '24.00', 'odometer_km' => 11870, 'image_url' => '/images/motorcycles/yamaha-nmax.webp',
        'description' => 'Roomy scooter with ABS and space for a passenger and a full-face helmet.',
    ],
    [
        'plate_number' => 'MR-1003', 'brand' => 'Vespa', 'model' => 'Primavera 150', 'year' => 2022, 'category' => 'scooter',
        'engine_cc' => 155, 'daily_rate' => '35.00', 'odometer_km' => 8420, 'image_url' => '/images/motorcycles/vespa-primavera-150.webp',
        'description' => 'Classic steel-bodied scooter for slow afternoons and good photos.',
    ],
    [
        'plate_number' => 'MR-2001', 'brand' => 'Yamaha', 'model' => 'MT-07', 'year' => 2023, 'category' => 'naked',
        'engine_cc' => 689, 'daily_rate' => '72.00', 'odometer_km' => 14310, 'image_url' => '/images/motorcycles/yamaha-mt-07.webp',
        'description' => 'Punchy twin that is friendly at low speed and quick when you want it to be.',
    ],
    [
        'plate_number' => 'MR-2002', 'brand' => 'KTM', 'model' => '390 Duke', 'year' => 2024, 'category' => 'naked',
        'engine_cc' => 399, 'daily_rate' => '48.00', 'odometer_km' => 5160, 'image_url' => '/images/motorcycles/ktm-390-duke.webp',
        'description' => 'Small, light and sharp. Fun on twisty roads and easy in traffic.',
    ],
    [
        'plate_number' => 'MR-2003', 'brand' => 'Triumph', 'model' => 'Street Triple 765 R', 'year' => 2023, 'category' => 'naked',
        'engine_cc' => 765, 'daily_rate' => '95.00', 'odometer_km' => 9030, 'image_url' => '/images/motorcycles/triumph-street-triple-765-r.webp',
        'description' => 'Fast three-cylinder bike for experienced riders.',
    ],
    [
        'plate_number' => 'MR-3001', 'brand' => 'Kawasaki', 'model' => 'Ninja 400', 'year' => 2023, 'category' => 'sport',
        'engine_cc' => 399, 'daily_rate' => '58.00', 'odometer_km' => 12750, 'image_url' => '/images/motorcycles/kawasaki-ninja-400.webp',
        'description' => 'Sporty looks with a relaxed riding position and gentle power.',
    ],
    [
        'plate_number' => 'MR-3002', 'brand' => 'Yamaha', 'model' => 'YZF-R7', 'year' => 2022, 'category' => 'sport',
        'engine_cc' => 689, 'daily_rate' => '88.00', 'odometer_km' => 10480, 'image_url' => '/images/motorcycles/yamaha-yzf-r7.webp',
        'description' => 'Full-size sport bike with clip-on bars and a committed riding position.',
    ],
    [
        'plate_number' => 'MR-4001', 'brand' => 'Honda', 'model' => 'Rebel 500', 'year' => 2023, 'category' => 'cruiser',
        'engine_cc' => 471, 'daily_rate' => '62.00', 'odometer_km' => 13920, 'image_url' => '/images/motorcycles/honda-rebel-500.webp',
        'description' => 'Low seat, light handling and an easy engine. Comfortable for shorter riders.',
    ],
    [
        'plate_number' => 'MR-4002', 'brand' => 'Royal Enfield', 'model' => 'Meteor 350', 'year' => 2023, 'category' => 'cruiser',
        'engine_cc' => 349, 'daily_rate' => '45.00', 'odometer_km' => 7650, 'image_url' => '/images/motorcycles/royal-enfield-meteor-350.webp',
        'description' => 'Unhurried cruiser made for back roads and coffee stops.',
    ],
    [
        'plate_number' => 'MR-4003', 'brand' => 'Harley-Davidson', 'model' => 'Sportster S', 'year' => 2022, 'category' => 'cruiser',
        'engine_cc' => 1252, 'daily_rate' => '145.00', 'odometer_km' => 8890, 'image_url' => '/images/motorcycles/harley-davidson-sportster-s.webp',
        'description' => 'Big torque and a big presence. For experienced riders.',
    ],
    [
        'plate_number' => 'MR-5001', 'brand' => 'BMW', 'model' => 'R 1250 RT', 'year' => 2022, 'category' => 'touring',
        'engine_cc' => 1254, 'daily_rate' => '160.00', 'odometer_km' => 21340, 'image_url' => '/images/motorcycles/bmw-r-1250-rt.webp',
        'description' => 'Long-distance comfort for two, with panniers, heated grips and an electric screen.',
    ],
    [
        'plate_number' => 'MR-5002', 'brand' => 'Kawasaki', 'model' => 'Versys 650', 'year' => 2023, 'category' => 'touring',
        'engine_cc' => 649, 'daily_rate' => '78.00', 'odometer_km' => 16220, 'image_url' => '/images/motorcycles/kawasaki-versys-650.webp',
        'status' => Motorcycle::STATUS_MAINTENANCE,
        'description' => 'Upright and comfortable all day, with room for luggage.',
    ],
    [
        'plate_number' => 'MR-6001', 'brand' => 'Honda', 'model' => 'CB500X', 'year' => 2022, 'category' => 'adventure',
        'engine_cc' => 471, 'daily_rate' => '65.00', 'odometer_km' => 18560, 'image_url' => '/images/motorcycles/honda-cb500x.webp',
        'description' => 'Goes anywhere with a road, and a little further. Easy to ride and good on fuel.',
    ],
    [
        'plate_number' => 'MR-6002', 'brand' => 'Suzuki', 'model' => 'V-Strom 650XT', 'year' => 2019, 'category' => 'adventure',
        'engine_cc' => 645, 'daily_rate' => '70.00', 'odometer_km' => 64180, 'image_url' => '/images/motorcycles/suzuki-v-strom-650xt.webp',
        'status' => Motorcycle::STATUS_RETIRED,
        'description' => 'Dependable adventure bike, now retired from the rental fleet.',
    ],
];
