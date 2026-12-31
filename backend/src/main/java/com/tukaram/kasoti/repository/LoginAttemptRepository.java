package com.tukaram.kasoti.repository;

import com.tukaram.kasoti.model.LoginAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface LoginAttemptRepository extends JpaRepository<LoginAttempt, String> {

    @Modifying
    @Query("DELETE FROM LoginAttempt a WHERE a.lastFailedAt < :cutoff")
    int deleteOlderThan(@Param("cutoff") LocalDateTime cutoff);

    @Modifying
    @Query("DELETE FROM LoginAttempt a WHERE a.username = :username")
    int deleteAllByUsername(@Param("username") String username);
}
