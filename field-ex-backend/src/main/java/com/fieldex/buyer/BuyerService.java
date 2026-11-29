package com.fieldex.buyer;

import com.fieldex.buyer.dto.BuyerDto;
import com.fieldex.buyer.dto.BuyerUpdateRequest;
import com.fieldex.user.Role;
import com.fieldex.user.User;
import com.fieldex.user.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BuyerService {

    private final BuyerRepository buyerRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<BuyerDto> getAllBuyers() {
        return buyerRepository.findAll().stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public BuyerDto getMyProfile() {
        User user = getCurrentUser();
        Buyer buyer = ensureBuyerProfile(user);
        return mapToDto(buyer);
    }

    @Transactional
    public BuyerDto updateMyProfile(BuyerUpdateRequest request) {
        User user = getCurrentUser();
        Buyer buyer = ensureBuyerProfile(user);

        buyer.setCompanyName(request.getCompanyName());
        buyer.setContactPerson(request.getContactPerson());
        buyer.setContactEmail(request.getEmail());
        buyer.setContactNumber(request.getPhone());
        buyer.setCountry(request.getCountry());
        buyer.setAddress(request.getAddress());
        buyer.setDestinationCity(request.getDestinationCity());
        buyer.setDestinationPort(request.getDestinationPort());
        buyer.setRegistrationInformation(request.getRegistrationInformation());

        buyer = buyerRepository.save(buyer);
        return mapToDto(buyer);
    }

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));
    }

    /** Resolves the Buyer entity for an active BUYER user, auto-provisioning a default profile if missing. */
    @Transactional
    public Buyer ensureBuyerProfile(User user) {
        return buyerRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    if (user.getRole() != Role.BUYER || !user.isActive()) {
                        throw new EntityNotFoundException("Buyer profile not found for current user");
                    }
                    Buyer created = Buyer.builder()
                            .companyName(user.getName() + " Enterprise")
                            .contactPerson(user.getName())
                            .contactEmail(user.getEmail())
                            .user(user)
                            .build();
                    created.setActive(true);
                    return buyerRepository.save(created);
                });
    }

    private BuyerDto mapToDto(Buyer buyer) {
        return BuyerDto.builder()
                .id(buyer.getId())
                .companyName(buyer.getCompanyName())
                .contactPerson(buyer.getContactPerson())
                .email(buyer.getContactEmail())
                .phone(buyer.getContactNumber())
                .country(buyer.getCountry())
                .address(buyer.getAddress())
                .destinationCity(buyer.getDestinationCity())
                .destinationPort(buyer.getDestinationPort())
                .registrationInformation(buyer.getRegistrationInformation())
                .active(buyer.isActive())
                .createdAt(buyer.getCreatedAt())
                .updatedAt(buyer.getUpdatedAt())
                .build();
    }
}
