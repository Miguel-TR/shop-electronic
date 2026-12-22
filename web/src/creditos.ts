const COMMONS = 'https://commons.wikimedia.org/wiki/File:';
const LICENCIAS = {
    'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
    'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
    'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/',
    CC0: 'https://creativecommons.org/publicdomain/zero/1.0/'
};

type Fila = [foto: string, autor: string, licencia: keyof typeof LICENCIAS, archivo: string];

const FOTOS: Fila[] = [
    ['Casco urbano', 'SonOfWasps', 'CC BY 4.0', 'Bicycle_Helmet_0085_Transparent.png'],
    ['Casco de ruta', 'MET Helmets', 'CC BY-SA 4.0', 'Met_trenta_3k_carbon_mips_bicycle_helmet.jpg'],
    ['Jersey', 'Adenosine Triphosphate', 'CC BY-SA 4.0', 'WTOS_Delft_cycling_jacket_front.jpg'],
    ['Guantes', 'MMRE123', 'CC BY-SA 4.0', 'BMX_glove_-_top.jpg'],
    ['Luz delantera', 'Suyash Dwivedi', 'CC BY-SA 4.0', 'USB_rechargeable_bicycle_headlight_is_OFF_(3).jpg'],
    ['Luz trasera', 'Singlespeedfahrer', 'CC0', 'Fahrrad_R%C3%BCckleuchte_Sigma_Hiro.jpg'],
    ['Bolso de asiento', 'Glory Cycles', 'CC BY 2.0', 'Spare_Seat_Bag_on_Cane_Creek_eeSilk_02.jpg'],
    ['Alforja', 'Matti Blume', 'CC BY-SA 4.0', 'OutDoor_2018,_Friedrichshafen_(1X7A0503).jpg'],
    ['Portada', 'Gongafa', 'CC0', 'ASCENDU_3x3_mountain_bike_ascending_Ocejon_Peak_(2046m),_Spain.png']
];

export const CREDITOS = FOTOS.map(([foto, autor, licencia, archivo]) => ({ foto, autor, licencia, licenciaUrl: LICENCIAS[licencia], url: COMMONS + archivo }));
