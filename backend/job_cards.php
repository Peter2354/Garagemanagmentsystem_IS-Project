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
        // Get job cards - can filter by staff_id or get specific job_card_id
        if (isset($_GET['job_card_id'])) {
            // Get specific job card with all details including parts used
            $query = "SELECT jc.*, b.booking_date, b.status as booking_status, b.notes as booking_notes,
                             c.first_name as customer_first_name, c.last_name as customer_last_name, 
                             c.phone as customer_phone,
                             v.make, v.model, v.license_plate,
                             s.service_name, s.base_price,
                             st.first_name as mechanic_first_name, st.last_name as mechanic_last_name
                      FROM JobCard jc
                      JOIN ServiceBooking b ON jc.booking_id = b.booking_id
                      JOIN Customer c ON b.customer_id = c.customer_id
                      JOIN Vehicle v ON b.vehicle_id = v.vehicle_id
                      LEFT JOIN Service s ON b.booked_service_id = s.service_id
                      LEFT JOIN Staff st ON jc.staff_id = st.staff_id
                      WHERE jc.job_card_id = :job_card_id";
            $stmt = $db->prepare($query);
            $stmt->bindParam(':job_card_id', $_GET['job_card_id']);
            $stmt->execute();
            $job_card = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($job_card) {
                // Get parts used for this job card
                $parts_query = "SELECT pu.*, i.part_name, i.part_number 
                               FROM PartUsed pu
                               JOIN Inventory i ON pu.part_id = i.part_id
                               WHERE pu.job_card_id = :job_card_id";
                $parts_stmt = $db->prepare($parts_query);
                $parts_stmt->bindParam(':job_card_id', $_GET['job_card_id']);
                $parts_stmt->execute();
                $job_card['parts_used'] = $parts_stmt->fetchAll(PDO::FETCH_ASSOC);
            }
            
            echo json_encode($job_card);
        } elseif (isset($_GET['staff_id'])) {
            // Get all job cards for a specific mechanic
            $query = "SELECT jc.*, b.booking_date, b.status as booking_status,
                             c.first_name as customer_first_name, c.last_name as customer_last_name,
                             v.make, v.model, v.license_plate,
                             s.service_name
                      FROM JobCard jc
                      JOIN ServiceBooking b ON jc.booking_id = b.booking_id
                      JOIN Customer c ON b.customer_id = c.customer_id
                      JOIN Vehicle v ON b.vehicle_id = v.vehicle_id
                      LEFT JOIN Service s ON b.booked_service_id = s.service_id
                      WHERE jc.staff_id = :staff_id
                      ORDER BY jc.start_time DESC";
            $stmt = $db->prepare($query);
            $stmt->bindParam(':staff_id', $_GET['staff_id']);
            $stmt->execute();
            $job_cards = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($job_cards);
        } else {
            // Get all job cards
            $query = "SELECT jc.*, b.booking_date, b.status as booking_status,
                             c.first_name as customer_first_name, c.last_name as customer_last_name,
                             v.make, v.model, v.license_plate,
                             s.service_name,
                             st.first_name as mechanic_first_name, st.last_name as mechanic_last_name
                      FROM JobCard jc
                      JOIN ServiceBooking b ON jc.booking_id = b.booking_id
                      JOIN Customer c ON b.customer_id = c.customer_id
                      JOIN Vehicle v ON b.vehicle_id = v.vehicle_id
                      LEFT JOIN Service s ON b.booked_service_id = s.service_id
                      LEFT JOIN Staff st ON jc.staff_id = st.staff_id
                      ORDER BY jc.start_time DESC";
            $stmt = $db->prepare($query);
            $stmt->execute();
            $job_cards = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode($job_cards);
        }
        break;

    case 'POST':
        $data = json_decode(file_get_contents("php://input"));
        
        // Check if this is adding a part or creating a job card
        if (isset($_GET['action']) && $_GET['action'] === 'add_part') {
            // Add part to job card
            if(!empty($data->job_card_id) && !empty($data->part_id) && !empty($data->quantity_used)) {
                try {
                    $db->beginTransaction();
                    
                    // Get current part price from inventory
                    $price_query = "SELECT unit_price, stock_quantity FROM Inventory WHERE part_id = :part_id";
                    $price_stmt = $db->prepare($price_query);
                    $price_stmt->bindParam(':part_id', $data->part_id);
                    $price_stmt->execute();
                    $part_info = $price_stmt->fetch(PDO::FETCH_ASSOC);
                    
                    if (!$part_info) {
                        throw new Exception("Part not found");
                    }
                    
                    if ($part_info['stock_quantity'] < $data->quantity_used) {
                        throw new Exception("Insufficient stock");
                    }
                    
                    // Insert into PartUsed
                    $insert_query = "INSERT INTO PartUsed (job_card_id, part_id, quantity_used, price_per_unit) 
                                    VALUES (:job_card_id, :part_id, :quantity_used, :price_per_unit)";
                    $insert_stmt = $db->prepare($insert_query);
                    $insert_stmt->bindParam(':job_card_id', $data->job_card_id);
                    $insert_stmt->bindParam(':part_id', $data->part_id);
                    $insert_stmt->bindParam(':quantity_used', $data->quantity_used);
                    $insert_stmt->bindParam(':price_per_unit', $part_info['unit_price']);
                    $insert_stmt->execute();
                    
                    // CRITICAL: Update inventory - reduce stock
                    $update_inventory = "UPDATE Inventory 
                                        SET stock_quantity = stock_quantity - :quantity_used 
                                        WHERE part_id = :part_id";
                    $update_stmt = $db->prepare($update_inventory);
                    $update_stmt->bindParam(':quantity_used', $data->quantity_used);
                    $update_stmt->bindParam(':part_id', $data->part_id);
                    $update_stmt->execute();
                    
                    $db->commit();
                    
                    http_response_code(201);
                    echo json_encode([
                        "success" => true,
                        "message" => "Part added to job card and inventory updated.",
                        "part_used_id" => $db->lastInsertId()
                    ]);
                } catch (Exception $e) {
                    $db->rollBack();
                    http_response_code(400);
                    echo json_encode(["success" => false, "message" => $e->getMessage()]);
                }
            } else {
                http_response_code(400);
                echo json_encode(["success" => false, "message" => "Incomplete data for adding part."]);
            }
        } else {
            // Create new job card
            if(!empty($data->booking_id) && !empty($data->staff_id)) {
                try {
                    $db->beginTransaction();
                    
                    // Create job card
                    $query = "INSERT INTO JobCard (booking_id, staff_id, start_time, diagnosis) 
                             VALUES (:booking_id, :staff_id, NOW(), :diagnosis)";
                    $stmt = $db->prepare($query);
                    
                    $diagnosis = isset($data->diagnosis) ? $data->diagnosis : '';
                    
                    $stmt->bindParam(':booking_id', $data->booking_id);
                    $stmt->bindParam(':staff_id', $data->staff_id);
                    $stmt->bindParam(':diagnosis', $diagnosis);
                    $stmt->execute();
                    
                    $job_card_id = $db->lastInsertId();
                    
                    // Update booking status to 'In Progress'
                    $update_booking = "UPDATE ServiceBooking SET status = 'In Progress' WHERE booking_id = :booking_id";
                    $update_stmt = $db->prepare($update_booking);
                    $update_stmt->bindParam(':booking_id', $data->booking_id);
                    $update_stmt->execute();
                    
                    $db->commit();
                    
                    http_response_code(201);
                    echo json_encode([
                        "success" => true,
                        "message" => "Job Card created and booking status updated.",
                        "job_card_id" => $job_card_id
                    ]);
                } catch (Exception $e) {
                    $db->rollBack();
                    http_response_code(503);
                    echo json_encode(["success" => false, "message" => "Unable to create Job Card: " . $e->getMessage()]);
                }
            } else {
                http_response_code(400);
                echo json_encode(["success" => false, "message" => "Incomplete data."]);
            }
        }
        break;

    case 'PUT':
        $data = json_decode(file_get_contents("php://input"));
        
        if (isset($_GET['action']) && $_GET['action'] === 'update_diagnosis') {
            // Update diagnosis and notes
            if(!empty($data->job_card_id)) {
                $query = "UPDATE JobCard SET diagnosis = :diagnosis WHERE job_card_id = :job_card_id";
                $stmt = $db->prepare($query);
                
                $diagnosis = isset($data->diagnosis) ? $data->diagnosis : '';
                
                $stmt->bindParam(':diagnosis', $diagnosis);
                $stmt->bindParam(':job_card_id', $data->job_card_id);
                
                if($stmt->execute()) {
                    http_response_code(200);
                    echo json_encode(["success" => true, "message" => "Diagnosis updated."]);
                } else {
                    http_response_code(503);
                    echo json_encode(["success" => false, "message" => "Unable to update diagnosis."]);
                }
            } else {
                http_response_code(400);
                echo json_encode(["success" => false, "message" => "Job Card ID required."]);
            }
        } elseif (isset($_GET['action']) && $_GET['action'] === 'complete') {
            // Complete job and generate invoice
            if(!empty($data->job_card_id) && isset($data->labor_cost)) {
                try {
                    $db->beginTransaction();
                    
                    // Update job card with labor cost and end time
                    $update_jc = "UPDATE JobCard 
                                 SET total_labor_cost = :labor_cost, end_time = NOW() 
                                 WHERE job_card_id = :job_card_id";
                    $jc_stmt = $db->prepare($update_jc);
                    $jc_stmt->bindParam(':labor_cost', $data->labor_cost);
                    $jc_stmt->bindParam(':job_card_id', $data->job_card_id);
                    $jc_stmt->execute();
                    
                    // Calculate total parts cost
                    $parts_query = "SELECT SUM(quantity_used * price_per_unit) as parts_total 
                                   FROM PartUsed 
                                   WHERE job_card_id = :job_card_id";
                    $parts_stmt = $db->prepare($parts_query);
                    $parts_stmt->bindParam(':job_card_id', $data->job_card_id);
                    $parts_stmt->execute();
                    $parts_result = $parts_stmt->fetch(PDO::FETCH_ASSOC);
                    $parts_total = $parts_result['parts_total'] ?? 0;
                    
                    // Calculate totals
                    $subtotal = $parts_total + $data->labor_cost;
                    $tax_rate = 0.16; // 16% VAT
                    $tax_amount = $subtotal * $tax_rate;
                    $total_amount = $subtotal + $tax_amount;
                    
                    // Create invoice
                    $invoice_query = "INSERT INTO Invoice (job_card_id, invoice_date, total_amount, tax_amount, status) 
                                     VALUES (:job_card_id, NOW(), :total_amount, :tax_amount, 'Pending')";
                    $invoice_stmt = $db->prepare($invoice_query);
                    $invoice_stmt->bindParam(':job_card_id', $data->job_card_id);
                    $invoice_stmt->bindParam(':total_amount', $total_amount);
                    $invoice_stmt->bindParam(':tax_amount', $tax_amount);
                    $invoice_stmt->execute();
                    
                    $invoice_id = $db->lastInsertId();
                    
                    // Update booking status to 'Completed'
                    $get_booking = "SELECT booking_id FROM JobCard WHERE job_card_id = :job_card_id";
                    $get_stmt = $db->prepare($get_booking);   
                    $get_stmt->bindParam(':job_card_id', $data->job_card_id);
                    $get_stmt->execute();
                    $booking = $get_stmt->fetch(PDO::FETCH_ASSOC);
                    
                    $update_booking = "UPDATE ServiceBooking SET status = 'Completed' WHERE booking_id = :booking_id";
                    $update_stmt = $db->prepare($update_booking);
                    $update_stmt->bindParam(':booking_id', $booking['booking_id']);
                    $update_stmt->execute();
                    
                    $db->commit();
                    
                    http_response_code(200);
                    echo json_encode([
                        "success" => true,
                        "message" => "Job completed and invoice generated.",
                        "invoice_id" => $invoice_id,
                        "total_amount" => $total_amount,
                        "tax_amount" => $tax_amount,
                        "subtotal" => $subtotal
                    ]);
                } catch (Exception $e) {
                    $db->rollBack();
                    http_response_code(503);
                    echo json_encode(["success" => false, "message" => "Unable to complete job: " . $e->getMessage()]);
                }
            } else {
                http_response_code(400);
                echo json_encode(["success" => false, "message" => "Job Card ID and labor cost required."]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Invalid action."]);
        }
        break;

    case 'DELETE':
        // Remove part from job card
        if (isset($_GET['part_used_id'])) {
            try {
                $db->beginTransaction();
                
                // Get part info before deleting
                $get_part = "SELECT part_id, quantity_used FROM PartUsed WHERE part_used_id = :part_used_id";
                $get_stmt = $db->prepare($get_part);
                $get_stmt->bindParam(':part_used_id', $_GET['part_used_id']);
                $get_stmt->execute();
                $part_info = $get_stmt->fetch(PDO::FETCH_ASSOC);
                
                if (!$part_info) {
                    throw new Exception("Part usage record not found");
                }
                
                // Delete from PartUsed
                $delete_query = "DELETE FROM PartUsed WHERE part_used_id = :part_used_id";
                $delete_stmt = $db->prepare($delete_query);
                $delete_stmt->bindParam(':part_used_id', $_GET['part_used_id']);
                $delete_stmt->execute();
                
                // Return part to inventory
                $return_inventory = "UPDATE Inventory 
                                    SET stock_quantity = stock_quantity + :quantity_used 
                                    WHERE part_id = :part_id";
                $return_stmt = $db->prepare($return_inventory);
                $return_stmt->bindParam(':quantity_used', $part_info['quantity_used']);
                $return_stmt->bindParam(':part_id', $part_info['part_id']);
                $return_stmt->execute();
                
                $db->commit();
                
                http_response_code(200);
                echo json_encode(["success" => true, "message" => "Part removed and returned to inventory."]);
            } catch (Exception $e) {
                $db->rollBack();
                http_response_code(503);
                echo json_encode(["success" => false, "message" => $e->getMessage()]);
            }
        } else {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Part Used ID required."]);
        }
        break;
}
?>
