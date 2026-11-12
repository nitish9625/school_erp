import { Directive, TemplateRef, ViewContainerRef, input, effect, inject } from '@angular/core';
import { PermissionService } from '../services/permission.service';
import { PermissionAction } from '../interfaces/permission.interface';

@Directive({
  selector: '[appHasPermission]',
  standalone: true
})
export class HasPermissionDirective {
  private readonly templateRef = inject(TemplateRef<any>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly permService = inject(PermissionService);

  readonly appHasPermission = input.required<string>();
  readonly appHasPermissionAction = input<PermissionAction>('view');

  constructor() {
    effect(() => {
      const code = this.appHasPermission();
      const action = this.appHasPermissionAction();

      const hasAccess = this.permService.hasPermission(code, action);

      this.viewContainer.clear();
      if (hasAccess) {
        this.viewContainer.createEmbeddedView(this.templateRef);
      }
    });
  }
}
