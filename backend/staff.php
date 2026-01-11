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
        $query = "SELECT staff_id, first_name, last_name, role, email, phone FROM Staff";
        $stmt = $db->prepare($query);
        $stmt->execute();
        $staff = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode($staff);
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"));
        if(!empty($data->first_name) && !empty($data->last_name) && !empty($data->role) && !empty($data->email) && !empty($data->password)) {
            $query = "INSERT INTO Staff (first_name, last_name, role, email, phone, password_hash) VALUES (:first_name, :last_name, :role, :email, :phone, :password_hash)";
            $stmt = $db->prepare($query);
            
            $password_hash = password_hash($data->password, PASSWORD_BCRYPT);
            
            $stmt->bindParam(':first_name', $data->first_name);
            $stmt->bindParam(':last_name', $data->last_name);
            $stmt->bindParam(':role', $data->role);
            $stmt->bindParam(':email', $data->email);
            $stmt->bindParam(':phone', $data->phone);
            $stmt->bindParam(':password_hash', $password_hash);
            
            if($stmt->execute()) {
                $staff_id = $db->lastInsertId();
                http_response_code(201);
                echo json_encode([
                    "success" => true,
                    "message" => "Staff member created.",
                    "staff_id" => $staff_id
                ]);
            } else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to create staff member."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data."]);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"));
        if(!empty($data->staff_id)) {
            $updates = [];
            $params = [':staff_id' => $data->staff_id];
            
            if(isset($data->first_name)) {
                $updates[] = "first_name = :first_name";
                $params[':first_name'] = $data->first_name;
            }
            if(isset($data->last_name)) {
                $updates[] = "last_name = :last_name";
                $params[':last_name'] = $data->last_name;
            }
            if(isset($data->role)) {
                $updates[] = "role = :role";
                $params[':role'] = $data->role;
            }
            if(isset($data->email)) {
                $updates[] = "email = :email";
                $params[':email'] = $data->email;
            }
            if(isset($data->phone)) {
                $updates[] = "phone = :phone";
                $params[':phone'] = $data->phone;
            }
            if(isset($data->password)) {
                $updates[] = "password_hash = :password_hash";
                $params[':password_hash'] = password_hash($data->password, PASSWORD_BCRYPT);
            }
            
            if(count($updates) > 0) {
                $query = "UPDATE Staff SET " . implode(', ', $updates) . " WHERE staff_id = :staff_id";
                $stmt = $db->prepare($query);
                
                foreach($params as $key => $value) {
                    $stmt->bindValue($key, $value);
                }
                
                if($stmt->execute()) {
                    http_response_code(200);
                    echo json_encode(["success" => true, "message" => "Staff member updated."]);
                } else {
                    http_response_code(503);
                    echo json_encode(["message" => "Unable to update staff member."]);
                }
            } else {
                http_response_code(400);
                echo json_encode(["message" => "No fields to update."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Staff ID required."]);
        }
        break;

    case 'DELETE':
        if(isset($_GET['staff_id'])) {
            $query = "DELETE FROM Staff WHERE staff_id = :staff_id";
            $stmt = $db->prepare($query);
            $stmt->bindParam(':staff_id', $_GET['staff_id']);
            
            if($stmt->execute()) {
                http_response_code(200);
                echo json_encode(["success" => true, "message" => "Staff member deleted."]);
            } else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to delete staff member."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Staff ID required."]);
        }
        break;
        
    // Add PUT and DELETE as needed
}
?>
