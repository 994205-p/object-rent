package com.objectrent.backend.object;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/objects")
@CrossOrigin(origins = "*")
public class RentalObjectController {

    private final RentalObjectService service;

    public RentalObjectController(RentalObjectService service) {
        this.service = service;
    }

    @GetMapping
    public List<RentalObject> getObjects(
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String category) {
        if ((name != null && !name.isBlank()) || (category != null && !category.isBlank())) {
            return service.searchObjects(name, category);
        }
        return service.getAllObjects();
    }

    @GetMapping("/{id}")
    public ResponseEntity<RentalObject> getObjectById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getObjectById(id));
    }

    @PostMapping
    public ResponseEntity<RentalObject> addObject(@RequestBody RentalObject obj) {
        return ResponseEntity.ok(service.addObject(obj));
    }

    @PutMapping("/{id}")
    public ResponseEntity<RentalObject> updateObject(@PathVariable Long id, @RequestBody RentalObject obj) {
        return ResponseEntity.ok(service.updateObject(id, obj));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteObject(@PathVariable Long id) {
        service.deleteObject(id);
        return ResponseEntity.noContent().build();
    }
}