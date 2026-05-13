import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class EstoqueService {

  private apiUrl = 'http://localhost:8081';
  private token = '';

  constructor(private http: HttpClient) {}

  setToken(token: string): void {
    this.token = token;
    localStorage.setItem('estoque-token', token);
  }

  getToken(): string {
    return this.token || localStorage.getItem('estoque-token') || '';
  }

  private headers(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.getToken()}`
    });
  }

  // Auth
  login(email: string, senha: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/auth/login`, { email, senha });
  }

  // Produtos
  getProdutos(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/produtos`, { headers: this.headers() });
  }

  getProdutosEstoqueBaixo(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/produtos/estoque-baixo`, { headers: this.headers() });
  }

  // Pedidos
  getPedidos(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/pedidos`, { headers: this.headers() });
  }

  // Movimentacoes
  getMovimentacoes(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/movimentacoes`, { headers: this.headers() });
  }

  // IA
  analisarEstoqueBaixo(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/ia/estoque-baixo`, { headers: this.headers() });
  }

  gerarRelatorioExecutivo(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/ia/relatorio-executivo`, { headers: this.headers() });
  }

  sugerirProdutos(categoria: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/ia/sugestoes?categoria=${categoria}`, { headers: this.headers() });
  }
}
