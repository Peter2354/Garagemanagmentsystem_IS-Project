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
        $query = "SELECT * FROM Inventory";
        $stmt = $db->prepare($query);
        $stmt->execute();
        $inventory = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode($inventory);
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"));
        if(!empty($data->part_name) && !empty($data->stock_quantity) && !empty($data->unit_price)) {
            $query = "INSERT INTO Inventory (part_name, part_number, stock_quantity, unit_price, low_stock_threshold) VALUES (:part_name, :part_number, :stock_quantity, :unit_price, :low_stock_threshold)";
            $stmt = $db->prepare($query);
            
            $part_number = isset($data->part_number) ? $data->part_number : null;
            $low_stock_threshold = isset($data->low_stock_threshold) ? $data->low_stock_threshold : 5;
            
            $stmt->bindParam(':part_name', $data->part_name);
            $stmt->bindParam(':part_number', $part_number);
            $stmt->bindParam(':stock_quantity', $data->stock_quantity);
            $stmt->bindParam(':unit_price', $data->unit_price);
            $stmt->bindParam(':low_stock_threshold', $low_stock_threshold);
            
            if($stmt->execute()) {
                $part_id = $db->lastInsertId();
                http_response_code(201);
                echo json_encode([
                    "success" => true,
                    "message" => "Part added to inventory.",
                    "part_id" => $part_id
                ]);
            } else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to add part."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data."]);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"));
        if(!empty($data->part_id)) {
            $updates = [];
            $params = [':part_id' => $data->part_id];
            
            if(isset($data->part_name)) {
                $updates[] = "part_name = :part_name";
                $params[':part_name'] = $data->part_name;
            }
            if(isset($data->part_number)) {
                $updates[] = "part_number = :part_number";
                $params[':part_number'] = $data->part_number;
            }
            if(isset($data->stock_quantity)) {
                $updates[] = "stock_quantity = :stock_quantity";
                $params[':stock_quantity'] = $data->stock_quantity;
            }
            if(isset($data->unit_price)) {
                $updates[] = "unit_price = :unit_price";
                $params[':unit_price'] = $data->unit_price;
            }
            if(isset($data->low_stock_threshold)) {
                $updates[] = "low_stock_threshold = :low_stock_threshold";
                $params[':low_stock_threshold'] = $data->low_stock_threshold;
            }
            
            if(count($updates) > 0) {
                $query = "UPDATE Inventory SET " . implode(', ', $updates) . " WHERE part_id = :part_id";
                $stmt = $db->prepare($query);
                
                foreach($params as $key => $value) {
                    $stmt->bindValue($key, $value);
                }
                
                if($stmt->execute()) {
                    http_response_code(200);
                    echo json_encode(["success" => true, "message" => "Inventory updated."]);
                } else {
                    http_response_code(503);
                    echo json_encode(["message" => "Unable to update inventory."]);
                }
            } else {
                http_response_code(400);
                echo json_encode(["message" => "No fields to update."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Part ID required."]);
        }
        break;

    case 'DELETE':
        if(isset($_GET['part_id'])) {
            $query = "DELETE FROM Inventory WHERE part_id = :part_id";
            $stmt = $db->prepare($query);
            $stmt->bindParam(':part_id', $_GET['part_id']);
            
            if($stmt->execute()) {
                http_response_code(200);
                echo json_encode(["success" => true, "message" => "Part deleted from inventory."]);
            } else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to delete part."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Part ID required."]);
        }
        break;
}
?>
