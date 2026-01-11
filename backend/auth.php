<?php
// auth.php - Handles user login and registration logic
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Max-Age: 3600");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

// FIX: Ensure the path to Database.php is correct relative to this file
include_once '../Config/Database.php';

$database = new Database();
$db = $database->connect();

// Get the posted data
$data = json_decode(file_get_contents("php://input"));

if (!isset($data->action)) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Action is required."]);
    exit();
}

if ($data->action == 'login') {
    if (!isset($data->email) || !isset($data->password)) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Incomplete login data."]);
        exit();
    }

    // --- Login Logic for Staff (Admin/Mechanic) ---
    $query = "SELECT * FROM Staff WHERE email = :email LIMIT 1";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':email', $data->email);
    $stmt->execute();

    if ($stmt->rowCount() > 0) {
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        
        // Check password hash
        if (password_verify($data->password, $row['password_hash'])) {
            unset($row['password_hash']);
            
            // Normalize role to lowercase for frontend consistency
            $userRole = strtolower($row['role']); 
            
            // Set the final type based on the role
            if ($userRole === 'admin') {
                $userType = 'admin'; 
            } elseif ($userRole === 'mechanic') {
                $userType = 'mechanic';
            } else {
                $userType = 'staff'; // Fallback for other staff roles
            }

            http_response_code(200);
            echo json_encode([
                "success" => true,
                "message" => "Login successful.",
                "user" => $row,
                "type" => $userType // Returns 'admin' or 'mechanic'
            ]);
            exit();
        } else {
            // Changed from 401 to 200 with success: false for security, 
            // but keeping 401 response code in the initial structure for debugging.
            http_response_code(401); 
            echo json_encode(["success" => false, "message" => "Invalid email or password."]);
            exit();
        }
    }

    // --- Login Logic for Customer ---
    $query = "SELECT * FROM Customer WHERE email = :email LIMIT 1";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':email', $data->email);
    $stmt->execute();

    if ($stmt->rowCount() > 0) {
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (password_verify($data->password, $row['password_hash'])) {
            unset($row['password_hash']);
            
            http_response_code(200);
            echo json_encode([
                "success" => true,
                "message" => "Login successful.",
                "user" => $row,
                "type" => "customer"
            ]);
            exit();
        } else {
            http_response_code(401);
            echo json_encode(["success" => false, "message" => "Invalid email or password."]);
            exit();
        }
    }

    // --- User not found in either table ---
    http_response_code(404);
    echo json_encode(["success" => false, "message" => "Invalid email or password."]);

} elseif ($data->action == 'register_customer') {
    // ... (Customer Registration Logic - unchanged as it was correct) ...
    if (!isset($data->first_name) || !isset($data->last_name) || !isset($data->email) || !isset($data->password) || !isset($data->phone)) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Incomplete registration data."]);
        exit();
    }

    // Check if email exists
    $check_query = "SELECT customer_id FROM Customer WHERE email = :email";
    $check_stmt = $db->prepare($check_query);
    $check_stmt->bindParam(':email', $data->email);
    $check_stmt->execute();

    if ($check_stmt->rowCount() > 0) {
        http_response_code(409);
        echo json_encode(["success" => false, "message" => "Email already exists."]);
        exit();
    }

    $query = "INSERT INTO Customer (first_name, last_name, email, password_hash, phone, address) VALUES (:first_name, :last_name, :email, :password_hash, :phone, :address)";
    $stmt = $db->prepare($query);

    $password_hash = password_hash($data->password, PASSWORD_BCRYPT);
    $address = isset($data->address) ? $data->address : '';

    $stmt->bindParam(':first_name', $data->first_name);
    $stmt->bindParam(':last_name', $data->last_name);
    $stmt->bindParam(':email', $data->email);
    $stmt->bindParam(':password_hash', $password_hash);
    $stmt->bindParam(':phone', $data->phone);
    $stmt->bindParam(':address', $address);

    if ($stmt->execute()) {
        http_response_code(201);
        echo json_encode(["success" => true, "message" => "Customer registered successfully. Please log in."]);
    } else {
        http_response_code(503);
        echo json_encode(["success" => false, "message" => "Unable to register customer due to a server error."]);
    }
    
} else {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Invalid action."]);
}
?>