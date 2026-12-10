# Yarbo

Controle y supervise su robot de jardín multifunción Yarbo desde Gladys (acceso en la nube).

## Instalación

En Gladys, abra **Integraciones**, luego la tienda de integraciones externas, busque **Yarbo** y pulse **Instalar**.

## Configuración

Abra la pestaña **Configuración** e introduzca el correo y la contraseña de su cuenta de la app Yarbo, la dirección de la API en la nube y el intervalo de actualización. **Probar la conexión** permite comprobarlos.

> Yarbo no publica una API oficial. Los puntos de acceso en la nube utilizados provienen de trabajos de la comunidad y no están verificados: si falla la conexión, revise la dirección de la API y los registros de la integración.

## Dispositivos

Cada robot de la cuenta se convierte en un dispositivo (identificado por su número de serie) con el nivel de batería, el estado (trabajando, cargando, en reposo, error), un interruptor del faro y un botón para volver a cargar.

## Escenas y paneles

- **Disparadores**: _Estado del robot modificado_ y _Batería del robot baja_ (menos del 20 %).
- **Acciones**: _Enviar el robot a cargar_, _Encender o apagar el faro del robot_, _Actualizar los robots_.
- **Widget** _Robots Yarbo_: batería, estado y botón para volver a cargar de cada robot.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-yarbo/issues).
