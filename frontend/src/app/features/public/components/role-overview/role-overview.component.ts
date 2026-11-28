import { Component } from '@angular/core';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-role-overview',
  standalone: true,
  imports: [IconComponent],
  template: `
    <section class="solution-section" id="solucion" aria-labelledby="solution-title">
      <div class="page-wrap solution-inner">
        <div class="section-heading">
          <p class="eyebrow">La operación, conectada</p>
          <h2 id="solution-title">Menos pasos sueltos entre el pedido y la mesa.</h2>
          <p>Un recorrido claro para cada persona del equipo, desde caja hasta el control del negocio.</p>
        </div>
        <div class="role-grid">
          <article class="role-card"><span class="role-number">01</span><app-icon name="orders" /><h3>Caja toma el pedido</h3><p>Registra mesa o para llevar, elige productos del menú y confirma el total.</p></article>
          <article class="role-card"><span class="role-number">02</span><app-icon name="chef" /><h3>Cocina y barra preparan</h3><p>Reciben sus comandas separadas y actualizan el avance hasta que todo esté listo.</p></article>
          <article class="role-card"><span class="role-number">03</span><app-icon name="chart" /><h3>Administración decide</h3><p>Revisa existencias, costos, márgenes y recomendaciones antes de actuar.</p></article>
        </div>
      </div>
    </section>
  `,
  styleUrl: './role-overview.component.scss',
})
export class RoleOverviewComponent {}
