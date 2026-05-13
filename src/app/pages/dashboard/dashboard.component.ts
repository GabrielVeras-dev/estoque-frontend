import { Component, inject, signal, OnInit, AfterViewInit, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { EstoqueService } from '../../services/estoque.service';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit, AfterViewInit {
  private estoqueService = inject(EstoqueService);
  private router = inject(Router);

  @ViewChild('chartPedidos') chartPedidosRef!: ElementRef;
  @ViewChild('chartMovimentacoes') chartMovimentacoesRef!: ElementRef;

  produtos = signal<any[]>([]);
  produtosEstoqueBaixo = signal<any[]>([]);
  pedidos = signal<any[]>([]);
  movimentacoes = signal<any[]>([]);

  carregando = signal(true);
  carregandoIa = signal(false);
  respostaIa = signal('');
  tituloIa = signal('');
  categoriaIa = '';

  sidebarAberta = signal(true);

  ngOnInit(): void {
    if (!this.estoqueService.getToken()) {
      this.router.navigate(['/login']);
      return;
    }
    this.carregarDados();
  }

  ngAfterViewInit(): void {
    setTimeout(() => this.criarGraficos(), 500);
  }

  carregarDados(): void {
    this.estoqueService.getProdutos().subscribe({
      next: (data) => this.produtos.set(data),
      error: () => this.router.navigate(['/login'])
    });

    this.estoqueService.getProdutosEstoqueBaixo().subscribe({
      next: (data) => this.produtosEstoqueBaixo.set(data)
    });

    this.estoqueService.getPedidos().subscribe({
      next: (data) => {
        this.pedidos.set(data);
        this.carregando.set(false);
        setTimeout(() => this.criarGraficos(), 100);
      }
    });

    this.estoqueService.getMovimentacoes().subscribe({
      next: (data) => this.movimentacoes.set(data)
    });
  }

  criarGraficos(): void {
    this.criarGraficoPedidos();
    this.criarGraficoMovimentacoes();
  }

  criarGraficoPedidos(): void {
    if (!this.chartPedidosRef) return;

    const pedidos = this.pedidos();
    const statusCount: Record<string, number> = {
      PENDENTE: 0, CONFIRMADO: 0, ENVIADO: 0, ENTREGUE: 0, CANCELADO: 0
    };
    pedidos.forEach(p => {
      if (statusCount[p.status] !== undefined) statusCount[p.status]++;
    });

    new Chart(this.chartPedidosRef.nativeElement, {
      type: 'doughnut',
      data: {
        labels: ['Pendente', 'Confirmado', 'Enviado', 'Entregue', 'Cancelado'],
        datasets: [{
          data: Object.values(statusCount),
          backgroundColor: ['#d69e2e', '#3182ce', '#805ad5', '#38a169', '#e53e3e'],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'bottom' }
        }
      }
    });
  }

  criarGraficoMovimentacoes(): void {
    if (!this.chartMovimentacoesRef) return;

    const movs = this.movimentacoes().slice(-10);
    const labels = movs.map((_, i) => `Mov ${i + 1}`);
    const entradas = movs.filter(m => m.tipo === 'ENTRADA').map(m => m.quantidade);
    const saidas = movs.filter(m => m.tipo === 'SAIDA').map(m => m.quantidade);

    new Chart(this.chartMovimentacoesRef.nativeElement, {
      type: 'bar',
      data: {
        labels: labels.slice(0, Math.max(entradas.length, saidas.length)),
        datasets: [
          {
            label: 'Entradas',
            data: entradas,
            backgroundColor: '#38a169'
          },
          {
            label: 'Saídas',
            data: saidas,
            backgroundColor: '#e53e3e'
          }
        ]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'top' } },
        scales: { y: { beginAtZero: true } }
      }
    });
  }

  get totalProdutos(): number {
    return this.produtos().length;
  }

  get totalEstoqueBaixo(): number {
    return this.produtosEstoqueBaixo().length;
  }

  get pedidosPendentes(): number {
    return this.pedidos().filter(p => p.status === 'PENDENTE').length;
  }

  get pedidosEntregues(): number {
    return this.pedidos().filter(p => p.status === 'ENTREGUE').length;
  }

  analisarEstoque(): void {
    this.carregandoIa.set(true);
    this.tituloIa.set('Análise de Estoque Crítico');
    this.respostaIa.set('');

    this.estoqueService.analisarEstoqueBaixo().subscribe({
      next: (res) => {
        this.respostaIa.set(res.analise);
        this.carregandoIa.set(false);
      },
      error: () => {
        this.respostaIa.set('Erro ao consultar a IA. Verifique sua chave do Groq.');
        this.carregandoIa.set(false);
      }
    });
  }

  gerarRelatorio(): void {
    this.carregandoIa.set(true);
    this.tituloIa.set('Relatório Executivo');
    this.respostaIa.set('');

    this.estoqueService.gerarRelatorioExecutivo().subscribe({
      next: (res) => {
        this.respostaIa.set(res.relatorio);
        this.carregandoIa.set(false);
      },
      error: () => {
        this.respostaIa.set('Erro ao gerar relatório.');
        this.carregandoIa.set(false);
      }
    });
  }

  sugerirProdutos(): void {
    if (!this.categoriaIa.trim()) return;

    this.carregandoIa.set(true);
    this.tituloIa.set(`Sugestões para: ${this.categoriaIa}`);
    this.respostaIa.set('');

    this.estoqueService.sugerirProdutos(this.categoriaIa).subscribe({
      next: (res) => {
        this.respostaIa.set(res.sugestoes);
        this.carregandoIa.set(false);
      },
      error: () => {
        this.respostaIa.set('Erro ao buscar sugestões.');
        this.carregandoIa.set(false);
      }
    });
  }

  sair(): void {
    localStorage.removeItem('estoque-token');
    this.router.navigate(['/login']);
  }

  toggleSidebar(): void {
    this.sidebarAberta.update(v => !v);
  }
}
