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
        $query = "SELECT * FROM Payment";
        $stmt = $db->prepare($query);
        $stmt->execute();
        $payments = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode($payments);
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"));
        if(!empty($data->invoice_id) && !empty($data->amount_paid)) {
            $query = "INSERT INTO Payment (invoice_id, payment_date, payment_method, amount_paid, transaction_reference) VALUES (:invoice_id, :payment_date, :payment_method, :amount_paid, :transaction_reference)";
            $stmt = $db->prepare($query);
            
            $payment_date = isset($data->payment_date) ? $data->payment_date : date('Y-m-d H:i:s');
            $payment_method = isset($data->payment_method) ? $data->payment_method : 'Cash';
            $transaction_reference = isset($data->transaction_reference) ? $data->transaction_reference : '';
            
            $stmt->bindParam(':invoice_id', $data->invoice_id);
            $stmt->bindParam(':payment_date', $payment_date);
            $stmt->bindParam(':payment_method', $payment_method);
            $stmt->bindParam(':amount_paid', $data->amount_paid);
            $stmt->bindParam(':transaction_reference', $transaction_reference);
            
            if($stmt->execute()) {
                // Update Invoice status to Paid if fully paid (simplified logic)
                $update_query = "UPDATE Invoice SET status = 'Paid' WHERE invoice_id = :invoice_id";
                $update_stmt = $db->prepare($update_query);
                $update_stmt->bindParam(':invoice_id', $data->invoice_id);
                $update_stmt->execute();

                http_response_code(201);
                echo json_encode(["message" => "Payment recorded."]);
            } else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to record payment."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data."]);
        }
        break;
}
?>
