import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { IconComponent, IconName } from '../../../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-workspace-section-page',
  standalone: true,
  imports: [IconComponent],
  template: `
    <section class="section-page" aria-labelledby="section-title">
      <p class="eyebrow">{{ pageData()?.['eyebrow'] ?? 'EL VALLE · OPERACIÓN' }}</p>
      <div class="heading-row">
        <div><h1 id="section-title">{{ pageData()?.['title'] ?? 'Espacio de trabajo' }}</h1>
          <p>{{ pageData()?.['description'] ?? 'Información operativa del negocio.' }}</p>
        </div>
        <span class="heading-icon"><app-icon [name]="iconName()" /></span>
      </div>
      <div class="connection-note">
        <span class="note-mark"><app-icon name="store" /></span>
        <div><strong>Vista preparada para los datos del negocio</strong>
          <p>Los valores, estados y cálculos se mostrarán al conectar esta pantalla con la API.</p>
        </div>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; max-width: 1050px; margin-inline: auto; }
    .section-page { padding-top: .5rem; }
    .eyebrow { margin: 0 0 .7rem; color: #77857c; font-size: .65rem; font-weight: 750; letter-spacing: .12em; }
    .heading-row { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding-bottom: 1.5rem; border-bottom: 1px solid var(--color-line); }
    h1 { margin: 0 0 .6rem; font: 500 clamp(2.1rem, 4vw, 3.25rem)/1.05 Georgia, "Times New Roman", serif; letter-spacing: -.055em; }
    .heading-row p { margin: 0; color: #718078; font-size: .9rem; line-height: 1.6; }
    .heading-icon { display: grid; width: 3.25rem; height: 3.25rem; flex: 0 0 auto; place-items: center; border: 1px solid #dce5d9; border-radius: 1rem; background: #edf2ea; color: var(--color-forest); }
    .connection-note { display: flex; max-width: 620px; align-items: flex-start; gap: .8rem; margin-top: 2rem; padding: 1.15rem; border: 1px solid #e5e6dc; border-radius: 1rem; background: #fffefa; }
    .note-mark { display: grid; width: 2.1rem; height: 2.1rem; flex: 0 0 auto; place-items: center; border-radius: .7rem; background: #eef2e9; color: #526e57; }
    .note-mark app-icon { width: 1rem; height: 1rem; }
    .connection-note strong { font-size: .82rem; }
    .connection-note p { margin: .3rem 0 0; color: #78847c; font-size: .74rem; line-height: 1.55; }
  `,
})
export class WorkspaceSectionPageComponent {
  private readonly route = inject(ActivatedRoute);
  readonly pageData = toSignal(this.route.data, { initialValue: this.route.snapshot.data });
  readonly iconName = computed(
    () => (this.pageData()?.['icon'] as IconName | undefined) ?? 'home',
  );
}
