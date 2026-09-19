package com.project.farmer.service;

import com.project.dto.FarmerDTO;
import com.project.farmer.entity.Farmer;
import com.project.repository.FarmerRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class FarmerService {

    private final FarmerRepository farmerRepository;

    public FarmerService(FarmerRepository farmerRepository) {
        this.farmerRepository = farmerRepository;
    }

    public List<Farmer> getAllFarmers() {
        return farmerRepository.findAll();
    }

    public Farmer getFarmerById(Long id) {
        return farmerRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Farmer not found with id: " + id));
    }

    public Farmer getFarmerByUserId(Long userId) {
        return farmerRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Farmer not found with user id: " + userId));
    }

    public Farmer createFarmer(FarmerDTO dto) {
        Farmer farmer = Farmer.builder()
                .userId(dto.getUserId())
                .name(dto.getName())
                .email(dto.getEmail())
                .phone(dto.getPhone())
                .state(dto.getState())
                .village(dto.getVillage())
                .farmSize(dto.getFarmSize())
                .primaryCrop(dto.getPrimaryCrop())
                .soilType(dto.getSoilType())
                .irrigationType(dto.getIrrigationType())
                .farmingExperience(dto.getFarmingExperience())
                .build();
        return farmerRepository.save(farmer);
    }

    public Farmer updateFarmer(Long id, FarmerDTO dto) {
        Farmer farmer = getFarmerById(id);
        farmer.setName(dto.getName());
        farmer.setEmail(dto.getEmail());
        farmer.setPhone(dto.getPhone());
        farmer.setState(dto.getState());
        farmer.setVillage(dto.getVillage());
        farmer.setFarmSize(dto.getFarmSize());
        farmer.setPrimaryCrop(dto.getPrimaryCrop());
        farmer.setSoilType(dto.getSoilType());
        farmer.setIrrigationType(dto.getIrrigationType());
        farmer.setFarmingExperience(dto.getFarmingExperience());
        return farmerRepository.save(farmer);
    }

    public void deleteFarmer(Long id) {
        Farmer farmer = getFarmerById(id);
        farmerRepository.delete(farmer);
    }
}
