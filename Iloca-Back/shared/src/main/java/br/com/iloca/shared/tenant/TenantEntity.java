package br.com.iloca.shared.tenant;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import lombok.Getter;
import lombok.Setter;

/** Base de toda entidade de negócio: o empresa_id (tenant) vem sempre do JWT, nunca do payload. */
@MappedSuperclass
@Getter
@Setter
public abstract class TenantEntity {

    @Column(name = "empresa_id", nullable = false, updatable = false)
    private Long empresaId;
}
