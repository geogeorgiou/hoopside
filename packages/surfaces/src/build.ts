import {
  createSurface,
  updateComponents,
  updateDataModel,
} from '@ag-ui/a2ui-toolkit'
import type { A2UIOperation } from '@ag-ui/a2ui-toolkit'

import type { SurfaceAction } from './actions'
import { CATALOG_ID } from './catalog'
import type { ComponentName, ComponentProps } from './catalog'

/** A binding into the data model; relative inside a list template. */
export interface Binding {
  path: string
}

export function bind(path: string): Binding {
  return { path }
}

/** A component in a surface's flat list, addressed by its id. */
export type SurfaceComponent = {
  id: string
  component: ComponentName
} & Record<string, unknown>

/** One component; the compiler checks its props against the catalog. */
export function component<Name extends ComponentName>(
  id: string,
  name: Name,
  props: ComponentProps<Name>,
): SurfaceComponent {
  return { id, component: name, ...props }
}

/** Repeats one component for every item at a path in the data model. */
export function each(path: string, componentId: string) {
  return { componentId, path }
}

type ActionContext<Name extends SurfaceAction['name']> = Extract<
  SurfaceAction,
  { name: Name }
>['context']

/** An action whose context is known now or read from the data model later. */
export function action<Name extends SurfaceAction['name']>(
  name: Name,
  context: {
    [Key in keyof ActionContext<Name>]: ActionContext<Name>[Key] | Binding
  },
) {
  return { event: { name, context } }
}

/** The A2UI operations that put a surface on screen. `root` is drawn first. */
export function surface(
  surfaceId: string,
  components: SurfaceComponent[],
  data: Record<string, unknown>,
): A2UIOperation[] {
  return [
    createSurface(surfaceId, CATALOG_ID),
    updateComponents(surfaceId, components),
    updateDataModel(surfaceId, data),
  ]
}
