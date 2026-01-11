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
        if (isset($_GET['id'])) {
            $query = "SELECT customer_id, first_name, last_name, email, phone, address FROM Customer WHERE customer_id = :id";
            $stmt = $db->prepare($query);
            $stmt->bindParam(':id', $_GET['id']);
            $stmt->execute();
            $customer = $stmt->fetch(PDO::FETCH_ASSOC);
            if ($customer) {
                echo json_encode($customer);
            } else {
                http_response_code(404);
                echo json_encode(["message" => "Customer not found."]);
            }
        } else {
            $query = "SELECT customer_id, first_name, last_name, email, phone, address FROM Customer";
            $stmt = $db->prepare($query);
            $stmt->execute();
            $customers = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($customers);
        }
        break;

    // POST is handled in auth.php for registration, but admin might add customer too
    case 'POST':
        // Implementation for admin adding customer if needed
        break;
}
?>
