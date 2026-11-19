package br.com.iloca.iam.auth;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "login_tentativas")
@Getter
@Setter
@NoArgsConstructor
public class LoginTentativa {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "login", length = 80)
    private String login;

    @Column(name = "ip", length = 45)
    private String ip;

    @Column(name = "sucesso", nullable = false)
    private Boolean sucesso;

    @Column(name = "criado_em", nullable = false)
    private LocalDateTime criadoEm = LocalDateTime.now();
}
