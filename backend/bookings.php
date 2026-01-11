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
            // Get bookings for a specific customer with joined data
            $query = "SELECT b.*, v.make, v.model, v.license_plate, s.service_name, 
                      st.first_name, st.last_name, c.first_name as customer_first_name, 
                      c.last_name as customer_last_name
                      FROM ServiceBooking b
                      JOIN Vehicle v ON b.vehicle_id = v.vehicle_id
                      JOIN Customer c ON b.customer_id = c.customer_id
                      LEFT JOIN Service s ON b.booked_service_id = s.service_id
                      LEFT JOIN JobCard jc ON b.booking_id = jc.booking_id
                      LEFT JOIN Staff st ON jc.staff_id = st.staff_id
                      WHERE b.customer_id = :customer_id
                      ORDER BY b.booking_date DESC";
            $stmt = $db->prepare($query);
            $stmt->bindParam(':customer_id', $_GET['customer_id']);
            $stmt->execute();
            $bookings = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($bookings);
        } else {
            // Get all bookings with joined data
            $query = "SELECT b.*, v.make, v.model, v.license_plate, s.service_name,
                      st.first_name, st.last_name, c.first_name as customer_first_name,
                      c.last_name as customer_last_name, jc.staff_id
                      FROM ServiceBooking b
                      JOIN Customer c ON b.customer_id = c.customer_id
                      JOIN Vehicle v ON b.vehicle_id = v.vehicle_id
                      LEFT JOIN Service s ON b.booked_service_id = s.service_id
                      LEFT JOIN JobCard jc ON b.booking_id = jc.booking_id
                      LEFT JOIN Staff st ON jc.staff_id = st.staff_id
                      ORDER BY b.booking_date DESC";
            $stmt = $db->prepare($query);
            $stmt->execute();
            $bookings = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($bookings);
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"));
        if(!empty($data->customer_id) && !empty($data->vehicle_id) && !empty($data->booking_date)) {
            $query = "INSERT INTO ServiceBooking (customer_id, vehicle_id, booked_service_id, booking_date, notes, status) VALUES (:customer_id, :vehicle_id, :booked_service_id, :booking_date, :notes, :status)";
            $stmt = $db->prepare($query);
            
            $booked_service_id = isset($data->booked_service_id) ? $data->booked_service_id : null;
            $notes = isset($data->notes) ? $data->notes : '';
            $status = isset($data->status) ? $data->status : 'Scheduled';
            
            $stmt->bindParam(':customer_id', $data->customer_id);
            $stmt->bindParam(':vehicle_id', $data->vehicle_id);
            $stmt->bindParam(':booked_service_id', $booked_service_id);
            $stmt->bindParam(':booking_date', $data->booking_date);
            $stmt->bindParam(':notes', $notes);
            $stmt->bindParam(':status', $status);
            
            if($stmt->execute()) {
                $booking_id = $db->lastInsertId();
                http_response_code(201);
                echo json_encode([
                    "success" => true,
                    "message" => "Booking created.",
                    "booking_id" => $booking_id
                ]);
            } else {
                http_response_code(503);
                echo json_encode(["message" => "Unable to create booking."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Incomplete data."]);
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"));
        if(!empty($data->booking_id)) {
            // Check if we need to update JobCard or ServiceBooking
            if(isset($data->staff_id)) {
                // First, check if JobCard exists for this booking
                $checkQuery = "SELECT job_card_id FROM JobCard WHERE booking_id = :booking_id";
                $checkStmt = $db->prepare($checkQuery);
                $checkStmt->bindParam(':booking_id', $data->booking_id);
                $checkStmt->execute();
                
                if($checkStmt->rowCount() > 0) {
                    // Update existing JobCard
                    $row = $checkStmt->fetch(PDO::FETCH_ASSOC);
                    $updateJobCard = "UPDATE JobCard SET staff_id = :staff_id WHERE job_card_id = :job_card_id";
                    $stmt = $db->prepare($updateJobCard);
                    $stmt->bindParam(':staff_id', $data->staff_id);
                    $stmt->bindParam(':job_card_id', $row['job_card_id']);
                    $stmt->execute();
                } else {
                    // Create new JobCard
                    $createJobCard = "INSERT INTO JobCard (booking_id, staff_id, start_time) VALUES (:booking_id, :staff_id, NOW())";
                    $stmt = $db->prepare($createJobCard);
                    $stmt->bindParam(':booking_id', $data->booking_id);
                    $stmt->bindParam(':staff_id', $data->staff_id);
                    $stmt->execute();
                }
            }
            
            // Update ServiceBooking status if provided
            $updates = [];
            $params = [':booking_id' => $data->booking_id];
            
            if(isset($data->status)) {
                $updates[] = "status = :status";
                $params[':status'] = $data->status;
            }
            if(isset($data->notes)) {
                $updates[] = "notes = :notes";
                $params[':notes'] = $data->notes;
            }
            if(isset($data->booked_service_id)) {
                $updates[] = "booked_service_id = :booked_service_id";
                $params[':booked_service_id'] = $data->booked_service_id;
            }
            
            if(count($updates) > 0) {
                $query = "UPDATE ServiceBooking SET " . implode(', ', $updates) . " WHERE booking_id = :booking_id";
                $stmt = $db->prepare($query);
                
                foreach($params as $key => $value) {
                    $stmt->bindValue($key, $value);
                }
                
                $stmt->execute();
            }
            
            http_response_code(200);
            echo json_encode(["success" => true, "message" => "Booking updated."]);
        } else {
            http_response_code(400);
            echo json_encode(["message" => "Booking ID required."]);
        }
        break;
}
?>
