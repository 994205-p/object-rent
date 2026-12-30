package com.objectrent.backend.object;

import java.util.List;

import org.springframework.stereotype.Service;

@Service
public class RentalObjectService {

    private final RentalObjectRepository repository;

    public RentalObjectService(RentalObjectRepository repository) {
        this.repository = repository;
    }

    // --- Member 1 methods ---
    public List<RentalObject> getAllObjects() {
        return repository.findByAvailableTrueOrderByNameAsc();
    }

    public RentalObject getObjectById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Object not found with id: " + id));
    }

    public List<RentalObject> searchObjects(String name, String category) {
        if (name != null && !name.isBlank()) {
            return repository.findByAvailableTrueAndNameContainingIgnoreCaseOrderByNameAsc(name);
        }
        if (category != null && !category.isBlank()) {
            return repository.findByAvailableTrueAndCategoryIgnoreCaseOrderByNameAsc(category);
        }
        return getAllObjects();
    }

    // --- Member 2 methods (Object Management) ---
    public RentalObject addObject(RentalObject obj) {
        if (obj.getAvailable() == null) {
            obj.setAvailable(true);
        }
        return repository.save(obj);
    }

    public RentalObject updateObject(Long id, RentalObject updated) {
        RentalObject existing = getObjectById(id);
        existing.setName(updated.getName());
        existing.setDescription(updated.getDescription());
        existing.setCategory(updated.getCategory());
        existing.setDailyPrice(updated.getDailyPrice());
        existing.setAvailable(updated.getAvailable());
        return repository.save(existing);
    }

    public void deleteObject(Long id) {
        repository.deleteById(id);
    }
}