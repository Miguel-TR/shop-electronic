import type { ErroresCampos, Perfil } from '../tipos';
import { Campo } from './Campo';

const AYUDA_CLAVE = 'Al menos 8 caracteres, con mayúscula, minúscula, número y un símbolo (@ $ ! % * ? &).';

interface PropsDatos {
    errores: ErroresCampos;
    perfil?: Perfil;
}

export function CamposDatos({ errores, perfil }: PropsDatos) {
    return (
        <>
            <Campo name="nombre" etiqueta="Nombre" autoComplete="given-name" required minLength={2} maxLength={50} defaultValue={perfil?.nombre} error={errores.nombre} />
            <Campo name="apellido" etiqueta="Apellido" autoComplete="family-name" required minLength={2} maxLength={50} defaultValue={perfil?.apellido} error={errores.apellido} />
            <Campo name="email" etiqueta="Email" type="email" autoComplete="email" required maxLength={50} defaultValue={perfil?.email} error={errores.email} />
            <Campo
                name="telefono" etiqueta="Teléfono" type="tel" inputMode="numeric" autoComplete="tel-national" required pattern="[0-9]{8,10}"
                title="Entre 8 y 10 números" defaultValue={perfil?.telefono} error={errores.telefono} ayuda="Entre 8 y 10 números, sin espacios."
            />
            <Campo name="img" etiqueta="Foto de perfil (opcional)" type="file" accept=".jpg,.jpeg,.png,.gif" error={errores.img} ayuda="JPG, PNG o GIF de hasta 5 MB." />
        </>
    );
}

interface PropsClave {
    errores: ErroresCampos;
    nombre: string;
    etiqueta: string;
}

export function CamposClaveNueva({ errores, nombre, etiqueta }: PropsClave) {
    return (
        <>
            <Campo name={nombre} etiqueta={etiqueta} type="password" autoComplete="new-password" required minLength={8} error={errores[nombre]} ayuda={AYUDA_CLAVE} />
            <Campo name="passwordConfirmation" etiqueta="Repetí la contraseña" type="password" autoComplete="new-password" required error={errores.passwordConfirmation} />
        </>
    );
}
