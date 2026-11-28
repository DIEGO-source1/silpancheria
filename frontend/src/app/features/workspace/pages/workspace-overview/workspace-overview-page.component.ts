import { Component, inject } from '@angular/core';
import { SessionStore } from '../../../../core/auth/session.store';
import { ROLE_LABELS } from '../../../../core/auth/session-role';

@Component({
  selector: 'app-workspace-overview-page',
  standalone: true,
  template: `
    <section class="welcome-panel" aria-labelledby="welcome-title">
      <p class="eyebrow">EL VALLE · ESPACIO DE TRABAJO</p>
      <h1 id="welcome-title">La operación empieza aquí.</h1>
      <p>Elige una sección del menú para revisar tu área de trabajo. Cada vista se conectará a los datos oficiales del caso.</p>
      <div class="active-role"><span></span> Vista activa: {{ roleLabel }}</div>
    </section>
  `,
  styles: `
    :host { display: block; max-width: 880px; margin: 3vh auto; }
    .welcome-panel { position: relative; overflow: hidden; padding: clamp(2rem, 5vw, 4rem); border: 1px solid #e2e6dc; border-radius: 1.6rem; background: #edf1e9; }
    .welcome-panel::after { position: absolute; right: -4rem; bottom: -8rem; width: 21rem; height: 21rem; border: 1px solid #d5ded2; border-radius: 50%; box-shadow: 0 0 0 2.5rem #e7ede4, 0 0 0 5rem #eaf0e7; content: ""; }
    .eyebrow { margin: 0 0 1.1rem; color: #59715d; font-size: .67rem; font-weight: 750; letter-spacing: .12em; }
    h1 { max-width: 620px; margin: 0 0 1rem; font: 500 clamp(2.5rem, 5vw, 4.4rem)/1 Georgia, "Times New Roman", serif; letter-spacing: -.06em; }
    .welcome-panel > p:not(.eyebrow) { max-width: 510px; margin: 0; color: #66756a; font-size: .95rem; line-height: 1.7; }
    .active-role { position: relative; z-index: 1; display: flex; width: fit-content; align-items: center; gap: .5rem; margin-top: 2rem; padding: .6rem .8rem; border: 1px solid #dce5d9; border-radius: 999px; background: #fffefa; color: #46644f; font-size: .72rem; font-weight: 650; }
    .active-role span { width: .45rem; height: .45rem; border-radius: 50%; background: #62846a; }
  `,
})
export class WorkspaceOverviewPageComponent {
  private readonly sessionStore = inject(SessionStore);

  get roleLabel(): string {
    const role = this.sessionStore.session()?.role ?? 'caja';
    return ROLE_LABELS[role];
  }
}
