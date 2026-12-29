# ADR-001: Manejo de errores y contrato HTTP

- **Estado:** Aceptada
- **Fecha:** 2026-12-27

## Contexto

La API debe traducir errores de negocio, validación, persistencia y fallos inesperados a respuestas HTTP seguras y predecibles para el frontend. El backend ya cuenta con errores de dominio tipados y un filtro HTTP global, por lo que la decisión consiste en definir un contrato común sin duplicar la traducción en cada controlador ni exponer detalles internos de persistencia.

## Decisión

Se mantiene `DomainExceptionFilter` como traductor global en `shared/presentation`. El dominio y los casos de uso describen los fallos esperados mediante errores tipados; cuando Prisma detecta condiciones conocidas —como una clave duplicada, una referencia que impide borrar o un registro inexistente— el adaptador las traduce a errores del dominio. El filtro convierte luego esos errores a HTTP. Esta dirección evita que los controladores implementen respuestas distintas para la misma condición y evita que las capas internas dependan del formato HTTP.

Como contrato común, los errores esperados incluyen `statusCode`, un código estable, un mensaje público, `path` y `timestamp`. Para validaciones ordinarias se responde `400` con el mensaje `Verifica la información ingresada e intenta nuevamente.`; se conservan mensajes específicos cuando orientan al usuario sobre una regla de negocio o un dato financiero concreto.

En clientes, la eliminación exitosa responde `200` con `El cliente se ha eliminado correctamente.`; si existen facturas asociadas, se responde `409` con `No es posible eliminar este cliente porque tiene facturas asociadas.`; si no se encuentra el cliente, se responde `404` con `No se encontró el cliente solicitado.`; y una identificación fiscal duplicada responde `409` con `Ya existe un cliente registrado con esta identificación fiscal.`. Estos resultados hacen explícitos tanto el éxito como las restricciones referenciales y de unicidad para el consumidor de la API.

En productos, la eliminación exitosa responde `200` con `El producto se ha eliminado correctamente.`; un producto incluido en facturas responde `409` con `No es posible eliminar este producto porque está incluido en una o más facturas.`; un producto inexistente responde `404` con `No se encontró el producto solicitado.`; y un código duplicado responde `409` con `Ya existe un producto registrado con este código.`. Un precio negativo se rechaza con `400` y `El precio del producto debe ser mayor o igual a cero.`, mientras que una tasa ITBMS no permitida se rechaza con `400` y `Selecciona un porcentaje de ITBMS válido.`.

En facturación, el contrato establece `404` con `No se encontró la factura solicitada.` para una factura inexistente. Crear un borrador responde `201` con `La factura se ha guardado como borrador correctamente.`; actualizarlo responde `200` con `Los cambios de la factura se han guardado correctamente.`; emitir responde `200` con `La factura se ha emitido correctamente.`; pagar responde `200` con `La factura se ha marcado como pagada correctamente.`; y anular responde `200` con `La factura se ha anulado correctamente.`. Cuando el cliente seleccionado no existe, la API responde `404` con `El cliente seleccionado no se encuentra registrado.`; si falta un producto de una línea, responde `404` con `Uno de los productos seleccionados no se encuentra registrado.`.

Las reglas de entrada de facturas también forman parte de este contrato: una factura sin líneas responde `400` con `Agrega al menos un producto o servicio antes de guardar la factura.`; una cantidad inválida responde `400` con `La cantidad debe ser mayor que cero y tener como máximo tres decimales.`; las fechas inválidas responden `400` con `Verifica las fechas de emisión y vencimiento de la factura.`; y una anulación sin motivo no vacío responde `400` con `Indica el motivo de anulación de la factura.`. La edición de una factura emitida, pagada o anulada responde `409`, respectivamente, con `Esta factura ya fue emitida y no permite modificaciones.`, `Esta factura ya fue pagada y no permite modificaciones.` o `Esta factura está anulada y no permite modificaciones.`. Pagar un borrador responde `409` con `No es posible registrar el pago de una factura que todavía no ha sido emitida.`; pagar una factura ya pagada responde `409` con `Esta factura ya se encuentra pagada.`; anular una factura pagada responde `409` con `No es posible anular una factura que ya ha sido pagada.`; y emitir nuevamente responde `409` con `Esta factura ya fue emitida y tiene un número asignado.`.

Las respuestas exitosas de creación, actualización y transición de factura conservan los datos de la factura y agregan `message`, para que el frontend pueda presentar tanto el resultado como el recurso actualizado. La anulación requiere un `reason` no vacío; se valida en el DTO HTTP y nuevamente en el agregado para que la regla no dependa únicamente del transporte.

El filtro sustituye por el mensaje general solo las validaciones ordinarias. Los mensajes específicos permitidos de precio, cantidad e ITBMS, así como los errores tipados de importes y cálculos, permanecen precisos. En particular, `INVALID_AMOUNT`, `NEGATIVE_AMOUNT`, `NEGATIVE_PRICE`, `INVALID_TAX_RATE` y `NEGATIVE_CALCULATION_RESULT` conservan sus mensajes públicos en lugar de quedar ocultos detrás de un texto genérico.

Los fallos inesperados se registran en el servidor para diagnóstico, pero no se exponen al frontend. Su respuesta `500` es deliberadamente mínima y contiene exactamente `statusCode` y `message`:

```json
{
  "statusCode": 500,
  "message": "Ocurrió un problema al procesar tu solicitud. Inténtalo nuevamente."
}
```

La autenticación, añadida después ([ADR-003](./ADR-003-cookie-jwt-authentication.md)), usa el mismo formato: unas credenciales incorrectas responden `401` con `INVALID_CREDENTIALS` y `Correo o contraseña incorrectos.`, sin revelar cuál de los dos falló; una ruta protegida sin sesión válida responde `401` con `AUTHENTICATION_REQUIRED`; y una modificación desde un origen no permitido responde `403` con `INVALID_REQUEST_ORIGIN`. El frontend usa el código para distinguir una sesión vencida de un intento de login fallido.

Para PATCH de cliente se conserva el recurso actualizado y se añade `message`: si se modifica un campo, se identifica ese campo; si se modifican varios, se enumeran; y si no se envían campos modificables, se informa que no se modificó ningún campo.

## Consecuencias

La elección evita añadir una segunda capa de traducción de errores y da a los consumidores una forma consistente de distinguir fallos esperados por status y código. A cambio, el frontend y las pruebas deben respetar los cuerpos de respuesta definidos: DELETE de cliente devuelve `200` y un cuerpo, PATCH de cliente incluye un mensaje de campos modificados y las operaciones de factura que escriben incluyen `message`. El contrato de `500` sacrifica información diagnóstica en la respuesta para no revelar detalles internos; esa información queda disponible únicamente en los logs del servidor. Exigir un motivo para anular también obliga a los clientes HTTP a enviarlo y a mostrar la validación correspondiente.
