<?php
$base_url = "http://localhost/Garagemanagementsystem/backend/";

function test_endpoint($url, $method, $data = null) {
    $curl = curl_init();

    switch ($method) {
        case "POST":
            curl_setopt($curl, CURLOPT_POST, 1);
            if ($data)
                curl_setopt($curl, CURLOPT_POSTFIELDS, json_encode($data));
            break;
        case "PUT":
            curl_setopt($curl, CURLOPT_PUT, 1);
            break;
        default:
            if ($data)
                $url = sprintf("%s?%s", $url, http_build_query($data));
    }

    curl_setopt($curl, CURLOPT_URL, $url);
    curl_setopt($curl, CURLOPT_RETURNTRANSFER, 1);
    curl_setopt($curl, CURLOPT_HTTPHEADER, array('Content-Type: application/json'));

    $result = curl_exec($curl);
    $http_code = curl_getinfo($curl, CURLINFO_HTTP_CODE);
    
    curl_close($curl);

    echo "Testing $url [$method] ... ";
    if ($http_code >= 200 && $http_code < 300) {
        echo "OK ($http_code)\n";
        // echo "Response: $result\n";
    } else {
        echo "FAILED ($http_code)\n";
        echo "Response: $result\n";
    }
}

echo "Starting API Tests...\n";

// Test Auth
test_endpoint($base_url . "auth.php", "POST", ["action" => "login", "email" => "test@example.com", "password" => "password"]);

// Test Staff (GET)
test_endpoint($base_url . "staff.php", "GET");

// Test Services (GET)
test_endpoint($base_url . "services.php", "GET");

// Test Inventory (GET)
test_endpoint($base_url . "inventory.php", "GET");

echo "Tests Completed.\n";
?>
