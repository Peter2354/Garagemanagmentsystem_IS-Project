<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE");
header("Access-Control-Max-Age: 3600");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

include_once '../Config/Database.php';

$database = new Database();
$db = $database->connect();

$method = $_SERVER['REQUEST_METHOD'];

switch($method) {
    case 'GET':
        if (isset($_GET['customer_id'])) {
            $query = "SELECT * FROM Vehicle WHERE customer_id = :customer_id";
            $stmt = $db->prepare($query);
            $stmt->bindParam(':customer_id', $_GET['customer_id']);
            $stmt->execute();
            $vehicles = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($vehicles);
        } else {
            $query = "SELECT * FROM Vehicle";
            $stmt = $db->prepare($query);
            $stmt->execute();
            $vehicles = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($vehicles);
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"));
        if(!empty($data->customer_id) && !empty($data->make) && !empty($data->model) && !empty($data->license_plate)) {
            // Check if year is provided, if so include it in the query
            if(!empty($data->year)) {
                $query = "INSERT INTO Vehicle (customer_id, make, model, license_plate, year) VALUES (:customer_id, :make, :model, :license_plate, :year)";
            } else {
                $query = "INSERT INTO Vehicle (customer_id, make, model, license_plate) VALUES (:customer_id, :make, :model, :license_plate)";
            }
            
            $stmt = $db->prepare($query);
            
            $stmt->bindParam(':customer_id', $data->customer_id);
            $stmt->bindParam(':make', $data->make);
            $stmt->bindParam(':model', $data->model);
            $stmt->bindParam(':license_plate', $data->license_plate);
            
            // Bind year parameter if provided
            if(!empty($data->year)) {
                $stmt->bindParam(':year', $data->year);
            }
            
            if($stmt->execute()) {
                $vehicle_id = $db->lastInsertId();
                http_response_code(201);
                echo json_encode([
                    "success" => true,
                    "message" => "Vehicle added.",
                    "vehicle_id" => $vehicle_id
                ]);
            } else {
                $errorInfo = $stmt->errorInfo();
                error_log("Vehicle insert failed: " . print_r($errorInfo, true));
                http_response_code(503);
                echo json_encode(["success" => false, "message" => "Unable to add vehicle.", "error" => $errorInfo[2]]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Incomplete data. Required: customer_id, make, model, license_plate"]);
        }
        break;

    case 'DELETE':
        if(isset($_GET['vehicle_id'])) {
            $query = "DELETE FROM Vehicle WHERE vehicle_id = :vehicle_id";
            $stmt = $db->prepare($query);
            $stmt->bindParam(':vehicle_id', $_GET['vehicle_id']);
            
            if($stmt->execute()) {
                http_response_code(200);
                echo json_encode(["success" => true, "message" => "Vehicle deleted."]);
            } else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to delete vehicle."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Vehicle ID required."]);
        }
        break;
}
?>
