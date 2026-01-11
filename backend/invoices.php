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
        if (isset($_GET['invoice_id'])) {
            $query = "SELECT i.*, j.booking_id, c.first_name, c.last_name 
                      FROM Invoice i
                      JOIN JobCard j ON i.job_card_id = j.job_card_id
                      JOIN ServiceBooking b ON j.booking_id = b.booking_id
                      JOIN Customer c ON b.customer_id = c.customer_id
                      WHERE i.invoice_id = :invoice_id";
            $stmt = $db->prepare($query);
            $stmt->bindParam(':invoice_id', $_GET['invoice_id']);
            $stmt->execute();
            $invoice = $stmt->fetch(PDO::FETCH_ASSOC);
            echo json_encode($invoice);
        } else {
            $query = "SELECT i.*, j.booking_id, c.first_name, c.last_name 
                      FROM Invoice i
                      JOIN JobCard j ON i.job_card_id = j.job_card_id
                      JOIN ServiceBooking b ON j.booking_id = b.booking_id
                      JOIN Customer c ON b.customer_id = c.customer_id";
            $stmt = $db->prepare($query);
            $stmt->execute();
            $invoices = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($invoices);
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"));
        if(!empty($data->job_card_id) && !empty($data->total_amount)) {
            $query = "INSERT INTO Invoice (job_card_id, invoice_date, total_amount, tax_amount, status) VALUES (:job_card_id, :invoice_date, :total_amount, :tax_amount, :status)";
            $stmt = $db->prepare($query);
            
            $invoice_date = isset($data->invoice_date) ? $data->invoice_date : date('Y-m-d H:i:s');
            $tax_amount = isset($data->tax_amount) ? $data->tax_amount : 0.00;
            $status = isset($data->status) ? $data->status : 'Pending';
            
            $stmt->bindParam(':job_card_id', $data->job_card_id);
            $stmt->bindParam(':invoice_date', $invoice_date);
            $stmt->bindParam(':total_amount', $data->total_amount);
            $stmt->bindParam(':tax_amount', $tax_amount);
            $stmt->bindParam(':status', $status);
            
            if($stmt->execute()) {
                http_response_code(201);
                echo json_encode(["message" => "Invoice created."]);
            } else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to create invoice."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data."]);
        }
        break;
}
?>
