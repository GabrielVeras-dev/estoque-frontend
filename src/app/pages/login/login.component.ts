import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { EstoqueService } from '../../services/estoque.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  private estoqueService = inject(EstoqueService);
  private router = inject(Router);

  email = '';
  senha = '';
  erro = signal('');
  carregando = signal(false);

  fazerLogin(): void {
    if (!this.email || !this.senha) {
      this.erro.set('Preencha todos os campos');
      return;
    }

    this.carregando.set(true);
    this.erro.set('');

    this.estoqueService.login(this.email, this.senha).subscribe({
      next: (res) => {
        this.estoqueService.setToken(res.token);
        this.router.navigate(['/dashboard']);
      },
      error: () => {
        this.erro.set('Email ou senha inválidos');
        this.carregando.set(false);
      }
    });
  }
}
