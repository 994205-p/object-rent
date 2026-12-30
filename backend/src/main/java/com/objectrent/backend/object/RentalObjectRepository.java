package com.objectrent.backend.object;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface RentalObjectRepository extends JpaRepository<RentalObject, Long> {
    List<RentalObject> findByAvailableTrueOrderByNameAsc();
    List<RentalObject> findByAvailableTrueAndNameContainingIgnoreCaseOrderByNameAsc(String name);
    List<RentalObject> findByAvailableTrueAndCategoryIgnoreCaseOrderByNameAsc(String category);
}