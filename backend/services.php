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
        $query = "SELECT * FROM Service";
        $stmt = $db->prepare($query);
        $stmt->execute();
        $services = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode($services);
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"));
        if(!empty($data->service_name) && !empty($data->base_price)) {
            $query = "INSERT INTO Service (service_name, description, base_price) VALUES (:service_name, :description, :base_price)";
            $stmt = $db->prepare($query);
            
            $description = isset($data->description) ? $data->description : '';
            
            $stmt->bindParam(':service_name', $data->service_name);
            $stmt->bindParam(':description', $description);
            $stmt->bindParam(':base_price', $data->base_price);
            
            if($stmt->execute()) {
                http_response_code(201);
                echo json_encode(["message" => "Service added."]);
            } else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to add service."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data."]);
        }
        break;
}
?>
