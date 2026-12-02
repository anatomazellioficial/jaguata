package com.jaguata.plataforma.repository;

import com.jaguata.plataforma.domain.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;
import java.util.UUID;

public interface UsuarioRepository extends JpaRepository<Usuario, UUID>, JpaSpecificationExecutor<Usuario> {
    Optional<Usuario> findByEmail(String email);

    boolean existsByEmail(String email);

    java.util.List<Usuario> findByOngIdAndEmailVerificadoTrueAndNotificacoesEmailTrue(UUID ongId);

    java.util.List<Usuario> findByEmpresaIdAndEmailVerificadoTrueAndNotificacoesEmailTrue(UUID empresaId);
}
