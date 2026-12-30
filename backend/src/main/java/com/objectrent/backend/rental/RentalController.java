package com.objectrent.backend.rental;

import com.objectrent.backend.object.RentalObject;
import com.objectrent.backend.object.RentalObjectRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/rentals")
@CrossOrigin(origins = "*")
public class RentalController {

    private final RentalRepository rentalRepository;
    private final RentalObjectRepository objectRepository;

    public RentalController(RentalRepository rentalRepository, RentalObjectRepository objectRepository) {
        this.rentalRepository = rentalRepository;
        this.objectRepository = objectRepository;
    }

    @GetMapping
    public List<Rental> getAllRentals() {
        return rentalRepository.findAll();
    }

    @PostMapping
    public ResponseEntity<?> createRental(@RequestBody Rental rental) {
        RentalObject obj = objectRepository.findById(rental.getObjectId()).orElse(null);
        if (obj == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Object not found"));
        }
        if (obj.getOwnerId() != null && obj.getOwnerId().equals(rental.getUserId())) {
            return ResponseEntity.badRequest().body(Map.of("error", "You cannot book an object that you created."));
        }
        if (Boolean.FALSE.equals(obj.getAvailable())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Object is currently unavailable"));
        }

        long days = ChronoUnit.DAYS.between(rental.getStartDate(), rental.getEndDate());
        if (days <= 0) {
            days = 1;
        }
        rental.setTotalPrice(obj.getDailyPrice().multiply(BigDecimal.valueOf(days)));
        rental.setStatus("ACTIVE");

        if (rental.getPaymentMethod() == null || rental.getPaymentMethod().isBlank()) {
            rental.setPaymentMethod("UPI");
        }
        rental.setPaymentStatus("Cash on Pickup".equalsIgnoreCase(rental.getPaymentMethod()) ? "PENDING" : "PAID");

        obj.setAvailable(false);
        objectRepository.save(obj);

        return ResponseEntity.ok(rentalRepository.save(rental));
    }

    @PutMapping("/{id}/return")
    public ResponseEntity<?> returnRental(@PathVariable Long id) {
        Rental rental = rentalRepository.findById(id).orElse(null);
        if (rental == null) {
            return ResponseEntity.notFound().build();
        }
        rental.setStatus("RETURNED");
        rental.setPaymentStatus("PAID");
        rentalRepository.save(rental);

        objectRepository.findById(rental.getObjectId()).ifPresent(obj -> {
            obj.setAvailable(true);
            objectRepository.save(obj);
        });

        return ResponseEntity.ok(rental);
    }
}