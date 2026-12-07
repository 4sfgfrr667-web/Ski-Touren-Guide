"""
import_oeav.py – belegte österreichische Skitouren in data/tours.json übernehmen
===============================================================================

Gegenstück zu tools/import_swisstopo.py für Österreich.

Datenquelle
  Skitourenrouten Österreich, Südtirol, Bayern von Österreichischem Alpenverein
  (ÖAV), Deutschem Alpenverein (DAV) und Alpenverein Südtirol (AVS), über das
  Repository skitourenguru/Routes (fester Versionsstand, siehe COMMIT).
  Lizenz laut Datensatz: CC BY-ND 4.0. Die Nutzung abgeleiteter Daten in dieser
  App beruht auf der Angabe des Projektautors, über die Rechte zu verfügen
  (siehe docs/04_Datenmodell.md, Kapitel 4.8).

Ablauf
  1. Routen laden, Teilstücke zur Linie verketten (wie bei der Schweiz).
  2. Landeskoordinaten (EPSG:31287, MGI/Austria Lambert) in GPS-Koordinaten
     umrechnen (eigene Umrechnung, geprüft: Abweichung ca. 1 m).
  3. Nur Routen, deren Startpunkt in einer österreichischen Lawinenwarnregion
     liegt (der Datensatz enthält auch Südtirol und Bayern).
  4. Höhen aus dem europäischen Höhenmodell EU-DEM (25 m) über den freien
     Dienst OpenTopoData (höchstens 100 Punkte je Anfrage, 1 Anfrage/Sekunde).
  5. Daraus Höhenmeter, Steilheit, Exposition, Dauer – gleiche Regeln wie Schweiz.

Ausführen (Rechner mit Internet, nur Python 3), je Land einmal:
  python3 tools/import_oeav.py AT    # Österreich
  python3 tools/import_oeav.py DE    # Bayern
  python3 tools/import_oeav.py IT    # Südtirol
"""

import hashlib
import json
import math
import os
import sys
import time
import urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import import_swisstopo as ch  # gemeinsame Hilfsfunktionen  # noqa: E402
import assign_regions as ar  # noqa: E402

COMMIT = ch.COMMIT
RAW = "https://raw.githubusercontent.com/skitourenguru/Routes/" + COMMIT + "/Austria/"
DEM = "https://api.opentopodata.org/v1/eudem25m"
# Kandidaten für Bayern (ohne Schwierigkeitsangabe), abwechselnd von West nach Ost
DE_CANDIDATES = [904, 181, 6, 24, 29, 546, 561, 726, 4000, 183, 22, 27, 31, 547, 563, 728, 4001, 185, 172, 34, 32, 548, 630, 729, 4002, 186, 173, 5217, 565, 549, 631, 730, 4003, 187, 174, 5218, 568, 559, 633, 731, 4004, 188, 175, 5226, 571, 560, 634, 776, 4005, 246, 176, 5228, 572, 595, 635, 780, 4006, 248, 177, 5229, 711, 606, 636, 781, 4012, 250, 178, 6719, 715, 3857, 637, 783, 4013, 254, 179, 6725, 3894, 3858, 639, 784, 4014, 942, 180, 8537, 5202, 3859, 640, 785, 4015, 943, 182, 9120, 5203, 4527, 642, 786, 4016, 944, 958, 9121, 5204, 4539, 643, 787, 4017, 957, 5244, 9122, 5205, 5208, 645, 4591, 4018, 8143, 5245, 9131, 5206, 6606, 646, 5505, 4019, 8144, 5246, 9132, 5209, 6607, 647, 7529, 4020, 8559, 5247, 9133, 5210, 6885, 648, 7530, 4021, 8560, 5248, 9134, 5211, 6886, 725, 7531, 4022, 8561, 5249, 9135, 5213, 7052, 772, 7532, 4023, 8562, 5250, 9136, 5214, 8433, 773, 7533, 4024, 8563, 5251, 9137, 5215, 8434, 774, 7534, 4025, 8564, 5252, 9138, 5216, 8435, 775, 7540, 4026, 8565, 5253, 9139, 6727, 8436, 3880, 7541, 4027, 8566, 5254, 9352, 8447, 8437, 3881, 7542, 4028, 8567, 5257, 9353, 8448, 8438, 4533, 7543, 4029, 8568, 5258, 9354, 8518, 8439, 6755, 7544, 4030, 8569, 5259, 9355, 8519, 8440, 6756, 7547, 8706, 8570, 8539, 9356, 8526, 8441, 6764, 7551, 8707, 8571, 8540, 9357, 9145, 8442, 6765, 7555, 8708, 8572, 8541, 9147, 8443, 6767, 7568, 8709, 8573, 8542, 9148, 8444, 6768, 7574, 9014, 8574, 8543, 9154, 8445, 6769, 7576, 9015, 8575, 8544, 9155, 8446, 6770, 7577, 9016, 8576, 9104, 9156, 8514, 6776, 7578, 9023, 8577, 9105, 9157, 8515, 6777, 7579, 9024, 8578, 9106, 9158, 8527, 6778, 7580, 9025, 8579, 9107, 9159, 8528, 6779, 7581, 9028, 8580, 9108, 9160, 8529, 6780, 7582, 9029, 8581, 9109, 9164, 8530, 6781, 7583, 9030, 8582, 9110, 9165, 8531, 6784, 7584, 9031, 8583, 9111, 9166, 9170, 6788, 7585, 9032, 8584, 9112, 9167, 9173, 6791, 7586, 9033, 8585, 9113, 9168, 9174, 6792, 7587, 9034, 8586, 9114, 9169, 9175, 6793, 7588, 9035, 8587, 9115, 9171, 9176, 6794, 7589, 9036, 8594, 9116, 9172, 9177, 6795, 7590, 9038, 8595, 9117, 9214, 9178, 6796, 7591, 9039, 8596, 9118, 9334, 9181, 6797, 7592, 9040, 8597, 9119, 9336, 9182, 6798, 7593, 9041, 8598, 9123, 9337, 9183, 6800, 7594, 9042, 8599, 9124, 9338, 9184, 6801, 7598, 9043, 8600, 9125, 9339, 9185, 6802, 7599, 9044, 8601, 9126, 9340, 9186, 7082, 7600, 9045, 8602, 9127, 9341, 9187, 7083, 7601, 9046, 8603, 9128, 9342, 9188, 7092, 7602, 9047, 8628, 9129, 9343, 9189, 7096, 7603, 9049, 8629, 9140, 9344, 9190, 7097, 7604, 9052, 8631, 9141, 9345, 9191, 7102, 7605, 9056, 8632, 9142, 9347, 9192, 7137, 7606, 9057, 8641, 9143, 9348, 9193, 7142, 7607, 9058, 8642, 9144, 9349, 9194, 7143, 7608, 9059, 8655, 9358, 9350, 9195, 7145, 7609, 9060, 9091, 9360, 9389, 9196, 7339, 7610, 9067, 9092, 9361, 9390, 9197, 7340, 7611, 9089, 9093, 9363, 9490, 9198, 7526, 7612, 9090, 9094, 9364, 9491, 9199, 7527, 7613, 9451, 9095, 9365, 9492, 9200, 7528, 7614, 9476, 9096, 9386, 9494, 9201, 7545, 7615, 9478, 9097, 9519, 9495, 9204, 7546, 7617, 9479, 9098, 9520, 9498, 9205, 7548, 7618, 9480, 9099, 9521, 9550, 9207, 8492, 7619, 9481, 9100, 9522, 9551, 9208, 8493, 7620, 9483, 9149, 9523, 9553, 9308, 8494, 7622, 9484, 9150, 9524, 9554, 9323, 8495, 7623, 9488, 9151, 9525, 9555, 9326, 8513, 7624, 9489, 9153, 9527, 9556, 9327, 9081, 7625, 9536, 9368, 9528, 9557, 9328, 9082, 7627, 9583, 9369, 9529, 9558, 9329, 9083, 7628, 9584, 9370, 9538, 9559, 9332, 9084, 7629, 9585, 9371, 9539, 9496, 9085, 7630, 9586, 9372, 9541, 9514, 9086, 7631, 9587, 9373, 9542, 9515, 9088, 7632, 9588, 9374, 9544, 9516, 9202, 7796, 9589, 9375, 9545, 9546, 9203, 7813, 9590, 9376, 9548, 9209, 8467, 9591, 9377, 9549, 9210, 8473, 9592, 9378, 9552, 9211, 8475, 9593, 9380, 9212, 8476, 9594, 9381, 9213, 8491, 9595, 9382, 9285, 8710, 9383, 9286, 8711, 9384, 9287, 8712, 9385, 9288, 8713, 9391, 9289, 8714, 9392, 9290, 8716, 9394, 9291, 8717, 9395, 9293, 9001, 9400, 9294, 9002, 9401, 9295, 9003, 9486, 9300, 9004, 9487, 9301, 9005, 9530, 9302, 9006, 9532, 9310, 9007, 9560, 9311, 9008, 9561, 9313, 9009, 9562, 9314, 9011, 9563, 9315, 9012, 9564, 9320, 9013, 9565, 9512, 9017, 9513, 9018, 9019, 9020, 9021, 9022, 9061, 9062, 9065, 9066, 9068, 9069, 9070, 9073, 9074, 9075, 9076, 9077, 9078, 9079, 9080, 9215, 9216, 9218, 9219, 9220, 9221, 9224, 9227, 9231, 9250, 9251, 9252, 9253, 9254, 9255, 9257, 9258, 9259, 9260, 9261, 9262, 9266, 9269, 9273, 9274, 9275, 9316, 9318, 9500, 9501, 9502, 9503]


def technik_aus_steilheit(grad):
    """Schätzung, wenn die Quelle keine Schwierigkeit enthält: bis 30° → 1, bis 35° → 2, bis 40° → 3, darüber 4."""
    return 1 if grad <= 30 else 2 if grad <= 35 else 3 if grad <= 40 else 4


# Einstellungen je Land. Der Datensatz deckt Österreich, Bayern und Südtirol ab;
# das Land einer Route ergibt sich aus der Lawinenwarnregion ihres Startpunkts.
LANDS = {
    "AT": {"providers": ["AT-02", "AT-03", "AT-04", "AT-05", "AT-06", "AT-07", "AT-08"],
           "target": {1: 10, 2: 16, 3: 9, 4: 5}, "replace": {3788: "glungezer"},
           "gebiet": "Österreichische Alpen", "prefix": "at"},
    # Bayern: der Datensatz enthält für Bayern keine Schwierigkeit und keinen Starttyp.
    # Die technische Stufe wird daher aus der berechneten Steilheit geschätzt (estimate),
    # Kandidaten sind Routen, deren Start nicht nach Hütte/Haus/Biwak benannt ist.
    "DE": {"providers": ["DE-BY"],
           "target": {1: 6, 2: 8, 3: 4, 4: 2}, "replace": {},
           "gebiet": "Bayerische Alpen", "prefix": "de", "estimate": True, "candidates": DE_CANDIDATES},
    "IT": {"providers": ["IT-32-BZ"],
           "target": {1: 8, 2: 12, 3: 7, 4: 3}, "replace": {5054: "rittner-horn", 5160: "schoentaufspitze"},
           "gebiet": "Südtirol", "prefix": "it"},
}
LAND = "AT"
ATTRIBUTION = "© ÖAV, DAV, AVS – Ski Touring Routes for Austria, Germany and South Tyrol, CC BY-ND 4.0"

# Kandidaten in Prioritätsreihenfolge: alle Routen mit Schwierigkeit, Start an
# Straße/Bahn und sauber verkettbarem Verlauf, abwechselnd aus allen Gebieten und Stufen
CANDIDATES = [848, 4548, 842, 550, 3704, 481, 466, 901, 6528, 75, 850, 569, 649, 5220, 533, 732, 441, 13, 6625, 5436, 1001, 71, 852, 623, 651, 4417, 544, 727, 3925, 458, 6836, 10, 626, 3430, 6546, 7209, 449, 416, 856, 4560, 3658, 3848, 3739, 3927, 531, 5006, 853, 570, 650, 5221, 534, 737, 483, 41, 5437, 72, 860, 624, 721, 4418, 638, 798, 7069, 517, 78, 4534, 3497, 6548, 3828, 5010, 3075, 4561, 3728, 6763, 5501, 7113, 3794, 5014, 854, 625, 720, 5223, 535, 873, 490, 528, 82, 867, 4528, 790, 4419, 771, 4200, 7070, 3767, 80, 3621, 6668, 5024, 3076, 3741, 6874, 7159, 7120, 3835, 5017, 855, 628, 789, 5224, 542, 4201, 511, 3769, 83, 868, 4530, 797, 4420, 3844, 7535, 7115, 3770, 81, 3627, 7367, 5081, 3077, 7091, 7656, 7147, 3836, 5018, 858, 629, 804, 6723, 543, 4241, 667, 3780, 84, 870, 4531, 807, 4421, 3845, 7536, 7119, 3781, 91, 3639, 5130, 3078, 7094, 7690, 7205, 3888, 5027, 859, 4532, 808, 6728, 545, 4594, 886, 3783, 86, 882, 4536, 814, 5212, 3846, 7537, 7279, 3782, 99, 5131, 3080, 7130, 7691, 7208, 3904, 5045, 865, 4541, 815, 553, 5500, 3911, 3787, 90, 883, 4537, 829, 5230, 3850, 7539, 7330, 3784, 324, 5144, 4242, 7181, 7233, 3905, 5054, 872, 4542, 816, 558, 7635, 3912, 3788, 95, 3136, 4538, 3431, 5231, 3863, 3785, 325, 5182, 4250, 7240, 6505, 5055, 874, 4544, 834, 562, 7636, 3928, 3789, 304, 4202, 4540, 3434, 5232, 3876, 3786, 326, 6835, 4256, 6527, 5126, 875, 3494, 564, 7637, 3929, 3790, 330, 4203, 4543, 3435, 5237, 4415, 3807, 327, 4273, 6633, 5169, 876, 3541, 641, 7638, 3935, 3795, 331, 4207, 4545, 3490, 5239, 4416, 3808, 328, 4276, 6642, 877, 3542, 644, 7639, 7067, 3798, 332, 4209, 4546, 3496, 6703, 6750, 3810, 341, 4279, 6753, 879, 3551, 3841, 7640, 7071, 3809, 333, 4221, 4547, 3498, 6726, 6787, 3811, 343, 4293, 6754, 3910, 3559, 3842, 7641, 7072, 3813, 336, 4223, 4588, 3529, 6789, 3814, 364, 4306, 7380, 4204, 3560, 3843, 7642, 7075, 3821, 337, 4225, 3540, 6876, 3815, 365, 4307, 7397, 4208, 3561, 3847, 7643, 7079, 3833, 338, 4226, 3543, 6877, 3816, 373, 4308, 4219, 3562, 3849, 7080, 3834, 340, 4227, 3544, 6878, 3817, 383, 4309, 4220, 3563, 3851, 7148, 3838, 352, 4228, 3552, 6888, 3818, 5002, 4310, 4222, 3619, 3854, 7149, 3839, 354, 4231, 3553, 6889, 3819, 5007, 4311, 4237, 3633, 3855, 7150, 3840, 356, 4233, 3564, 6890, 3820, 5008, 4313, 4238, 3635, 3856, 7151, 3890, 358, 4234, 3565, 6892, 3822, 5009, 4314, 4244, 3637, 3860, 7156, 3897, 360, 4235, 3569, 7056, 3823, 5015, 7104, 4245, 3644, 3861, 7165, 3901, 361, 4236, 3580, 7093, 3824, 5028, 7276, 4246, 3645, 3862, 7170, 3902, 363, 4239, 3581, 7100, 3825, 5041, 4252, 3655, 3864, 7171, 3903, 366, 4240, 3582, 7101, 3827, 5099, 4253, 3659, 3865, 7172, 3919, 367, 4243, 3583, 7122, 3829, 5111, 4254, 3664, 3866, 7174, 6510, 379, 4248, 3584, 7123, 3830, 5112, 4255, 3683, 3873, 7212, 6511, 380, 4249, 3617, 7124, 3831, 5113, 4258, 3685, 3874, 7213, 6512, 5004, 4251, 3620, 7131, 3832, 5114, 4259, 3688, 3875, 7218, 6513, 5005, 4257, 3622, 3907, 5121, 4260, 3689, 3877, 7219, 6536, 5013, 4264, 3623, 3915, 5122, 4261, 3692, 3878, 7220, 6537, 5016, 4265, 3624, 3916, 5123, 4262, 3702, 3879, 7225, 6538, 5019, 4266, 3625, 3917, 5124, 4263, 3703, 6547, 7250, 6605, 5020, 4268, 3626, 3918, 5127, 4267, 3716, 6549, 7268, 6638, 5021, 4270, 3632, 6507, 5129, 4274, 3717, 6751, 6639, 5022, 4271, 3638, 6508, 5134, 4275, 3718, 6757, 6671, 5023, 4278, 3640, 6525, 5137, 4277, 3724, 6758, 6672, 5029, 4281, 3641, 6529, 5138, 4280, 3730, 6759, 6675, 5030, 4289, 3642, 6539, 5139, 4282, 3731, 6760, 6692, 5048, 4290, 3646, 6543, 5146, 4283, 3732, 6761, 6693, 5050, 4291, 3648, 6636, 5160, 4284, 3740, 6762, 6699, 5060, 4296, 3656, 6637, 5171, 4285, 3744, 6766, 6700, 5061, 4297, 3657, 6651, 5172, 4286, 3745, 6774, 6701, 5062, 4299, 3665, 6659, 5174, 4287, 3746, 6775, 6702, 5070, 4302, 3667, 6676, 5175, 4292, 3751, 6790, 7342, 5071, 4322, 3668, 6698, 5176, 4294, 3756, 6799, 7343, 5075, 4326, 3669, 7359, 5181, 4298, 4329, 6863, 7355, 5076, 4328, 3671, 7362, 5183, 4301, 4360, 6864, 7358, 5098, 4330, 3681, 7372, 5186, 4303, 6865, 7361, 5125, 4333, 3682, 7374, 5187, 4305, 6866, 7375, 5128, 4334, 3686, 7392, 5196, 4312, 6867, 7385, 5133, 4335, 3687, 7403, 5372, 4316, 6868, 7386, 5140, 4341, 3690, 5376, 4321, 6869, 7387, 5141, 4344, 3691, 5429, 4323, 6870, 7412, 5142, 4345, 3693, 5430, 4324, 6871, 5145, 4347, 3706, 6833, 4327, 6872, 5147, 4350, 3714, 6834, 4331, 6873, 5154, 4352, 3720, 4336, 6875, 5155, 4353, 3721, 4339, 6879, 5157, 4361, 3726, 4340, 6880, 5158, 7103, 3733, 4342, 6881, 5159, 7282, 3742, 4343, 6882, 5161, 7321, 3743, 4348, 6883, 5163, 3930, 4349, 6884, 5167, 4351, 6887, 5168, 4354, 7044, 5173, 4355, 7045, 5178, 4356, 7053, 5179, 4357, 7054, 5184, 4358, 7055, 5189, 4359, 7057, 5190, 4362, 7058, 5191, 4400, 7059, 5192, 4401, 7060, 5193, 7061, 5194, 7062, 5195, 7063, 7064, 7066, 7095, 7098, 7099, 7125, 7126, 7127, 7128, 7129, 7132, 7133, 7135, 7138, 7139, 7140, 7141, 7144, 7146, 7338]


def mgi_lambert_to_wgs84(x, y):
    """EPSG:31287 (MGI / Austria Lambert) → WGS84 (lat, lon). Lambert-Kegelprojektion
    auf dem Bessel-Ellipsoid, danach 7-Parameter-Helmert-Transformation (Datum MGI → WGS84)."""
    a, f = 6377397.155, 1 / 299.1528128
    e = math.sqrt(2 * f - f * f)
    p1, p2, p0, l0 = map(math.radians, (49.0, 46.0, 47.5, 13 + 1 / 3))
    x0 = y0 = 400000.0
    m = lambda p: math.cos(p) / math.sqrt(1 - (e * math.sin(p)) ** 2)
    t = lambda p: math.tan(math.pi / 4 - p / 2) / ((1 - e * math.sin(p)) / (1 + e * math.sin(p))) ** (e / 2)
    n = (math.log(m(p1)) - math.log(m(p2))) / (math.log(t(p1)) - math.log(t(p2)))
    F = m(p1) / (n * t(p1) ** n)
    r0 = a * F * t(p0) ** n
    dx, dy = x - x0, r0 - (y - y0)
    r = math.copysign(math.hypot(dx, dy), n)
    tt = (r / (a * F)) ** (1 / n)
    theta = math.atan2(dx, dy)
    lon = theta / n + l0
    lat = math.pi / 2 - 2 * math.atan(tt)
    for _ in range(10):
        lat = math.pi / 2 - 2 * math.atan(tt * ((1 - e * math.sin(lat)) / (1 + e * math.sin(lat))) ** (e / 2))
    # geozentrisch (Bessel, Höhe 0)
    N = a / math.sqrt(1 - (e * math.sin(lat)) ** 2)
    X, Y, Z = N * math.cos(lat) * math.cos(lon), N * math.cos(lat) * math.sin(lon), N * (1 - e * e) * math.sin(lat)
    # Helmert MGI → WGS84 (EPSG:1618, Positionsvektor-Konvention)
    tx, ty, tz, rx, ry, rz, s = 577.326, 90.129, 463.919, 5.137, 1.474, 5.297, 2.4232
    rx, ry, rz = (math.radians(v / 3600) for v in (rx, ry, rz))
    k = 1 + s * 1e-6
    X2 = tx + k * (X - rz * Y + ry * Z)
    Y2 = ty + k * (rz * X + Y - rx * Z)
    Z2 = tz + k * (-ry * X + rx * Y + Z)
    a2, f2 = 6378137.0, 1 / 298.257223563
    e2 = 2 * f2 - f2 * f2
    lon2 = math.atan2(Y2, X2)
    pp = math.hypot(X2, Y2)
    lat2 = math.atan2(Z2, pp * (1 - e2))
    for _ in range(10):
        N2 = a2 / math.sqrt(1 - e2 * math.sin(lat2) ** 2)
        lat2 = math.atan2(Z2 + e2 * N2 * math.sin(lat2), pp)
    return round(math.degrees(lat2), 5), round(math.degrees(lon2), 5)



def heights(points):
    """Höhen (m) für eine Liste von (lat, lon), in Paketen zu 100 Punkten."""
    out = []
    for i in range(0, len(points), 100):
        chunk = points[i:i + 100]
        q = "|".join(f"{la:.5f},{lo:.5f}" for la, lo in chunk)
        name = "dem_" + hashlib.sha1(q.encode()).hexdigest()[:16] + ".json"
        data = ch.cached_json(name, DEM + "?locations=" + urllib.parse.quote(q, safe=",|"))
        if name not in _seen:
            _seen.add(name)
            time.sleep(1.1)  # Fair-Use-Grenze des Dienstes
        out += [r.get("elevation") for r in data["results"]]
    return out


_seen = set()


def resample(line, n):
    d = [0.0]
    for a, b in zip(line, line[1:]):
        d.append(d[-1] + ch.dist(a, b))
    out, j = [], 0
    for k in range(n):
        t = d[-1] * k / (n - 1)
        while j < len(d) - 2 and d[j + 1] < t:
            j += 1
        f = (t - d[j]) / ((d[j + 1] - d[j]) or 1e-9)
        out.append((line[j][0] + f * (line[j + 1][0] - line[j][0]), line[j][1] + f * (line[j + 1][1] - line[j][1]), t))
    return out


def build(p, segments, region):
    cfg = LANDS[LAND]
    line = ch.chain([int(s) for s in str(p["segments"]).split(",")], segments)
    pts = resample(line, 150)
    hs = heights([mgi_lambert_to_wgs84(x, y) for x, y, _ in pts])
    prof = [{"e": x, "n": y, "d": d, "h": h} for (x, y, d), h in zip(pts, hs) if h is not None]
    if len(prof) < 20:
        raise RuntimeError("zu wenige Höhenwerte")
    if prof[0]["h"] > prof[-1]["h"]:
        prof = prof[::-1]
    start, summit = prof[0], max(prof, key=lambda q: q["h"])
    hm = round(summit["h"] - start["h"])
    km = ch.length(line) / 1000

    # Steilheit/Exposition: zentrale Differenzen mit 25 m (Rasterweite des EU-DEM),
    # an den steilsten Stellen der Spur und im oberen Teil, ohne Gipfelbereich (60 m)
    steep = sorted(range(1, len(prof)), key=lambda i: -(prof[i]["h"] - prof[i - 1]["h"]) / max(prof[i]["d"] - prof[i - 1]["d"], 1))[:15]
    upper = [i for i in range(len(prof)) if prof[i]["h"] >= start["h"] + 0.6 * hm][::6]
    idx = [i for i in sorted(set(steep + upper)) if math.hypot(prof[i]["e"] - summit["e"], prof[i]["n"] - summit["n"]) >= 60]
    step = 25.0
    nb = [(prof[i]["e"] + dx, prof[i]["n"] + dy) for i in idx for dx, dy in ((step, 0), (-step, 0), (0, step), (0, -step))]
    nh = heights([mgi_lambert_to_wgs84(x, y) for x, y in nb])
    samples = []
    for k in range(len(idx)):
        e1, e2, n1, n2 = nh[4 * k:4 * k + 4]
        if None in (e1, e2, n1, n2):
            continue
        dzdx, dzdy = (e1 - e2) / (2 * step), (n1 - n2) / (2 * step)
        slope = math.degrees(math.atan(math.hypot(dzdx, dzdy)))
        bearing = (math.degrees(math.atan2(-dzdx, -dzdy)) + 360) % 360
        samples.append((slope, ch.DIRS[int((bearing + 22.5) // 45) % 8]))
    max_slope = round(max(s for s, _ in samples)) if samples else None

    mdiff = int(p["mdiff"]) if p.get("mdiff") else None
    estimated = mdiff is None
    if estimated and max_slope is not None:
        tech = technik_aus_steilheit(max_slope)
    else:
        tech = ch.technik(mdiff) if mdiff else None
    gletscher = summit["h"] >= ch.GLACIER_FALLBACK_M
    s_lat, s_lon = mgi_lambert_to_wgs84(start["e"], start["n"])
    g_lat, g_lon = mgi_lambert_to_wgs84(summit["e"], summit["n"])
    return {
        "id": cfg["replace"].get(p["id"]) or cfg["prefix"] + "-" + ch.slug(p["stop"]),
        "name": p["stop"],
        "land": LAND,
        "region": "Lawinenwarnregion " + region["id"],
        "gebiet": cfg["gebiet"],
        "ausgangspunkt": {"name": p["start"], "hoehe": round(start["h"]), "koordinaten": {"lat": s_lat, "lon": s_lon}},
        "gipfelhoehe": round(summit["h"]),
        "hoehenmeter": hm,
        "dauerStunden": ch.dauer(hm, km),
        "tage": 1,
        "konditionelleSchwierigkeit": ch.kondition(hm),
        "technischeSchwierigkeit": tech,
        "sacSkala": ch.SAC.get(mdiff, str(mdiff)) if mdiff else None,
        "technikGeschaetzt": estimated,
        "maxHangneigung": max_slope,
        "exposition": ch.main_aspects(samples) if samples else [],
        "abfahrtscharakter": "gletscher" if gletscher else "steil" if (max_slope or 0) >= 38 else None,
        "frequentierung": None,
        "gletscher": gletscher,
        "streckeKm": round(km, 1),
        "koordinaten": {"lat": g_lat, "lon": g_lon},
        "lawinenregion": {"id": region["id"], "warndienst": region["warndienst"]},
        "beschreibung": f"Route von {p['start']} auf {p['stop']}, "
                        + (f"Schwierigkeit {ch.SAC.get(mdiff, mdiff)} (SAC-Skala). " if mdiff else "Schwierigkeit in der Quelle nicht angegeben, aus der Steilheit geschätzt. ")
                        + "Routenverlauf aus den Skitourenrouten von ÖAV, DAV und AVS; Höhen, Steilheit und Exposition aus dem europäischen Höhenmodell EU-DEM berechnet. "
                        "Vor der Tour aktuelle Verhältnisse und Fachliteratur prüfen.",
        "datenstatus": {
            "verifiziert": True,
            "art": "Offene Daten",
            "hinweis": ("Route aus den Skitourenrouten von ÖAV, DAV und AVS. Die Quelle enthält für diese Route keine Schwierigkeit: Die technische Stufe ist aus der berechneten Steilheit geschätzt." if estimated
                        else "Route und Schwierigkeit aus den Skitourenrouten von ÖAV, DAV und AVS.") + " Höhenwerte, Steilheit und Exposition aus dem Höhenmodell EU-DEM (25 m) berechnet, Dauer nach Faustformel geschätzt. Andrang und Abfahrtscharakter sind in der Quelle nicht enthalten.",
            "erstellt": ch.TODAY,
            "quelle": {
                "name": "Skitourenrouten Österreich, Bayern, Südtirol (ÖAV, DAV, AVS), über skitourenguru/Routes",
                "lizenz": "CC BY-ND 4.0; Nutzung abgeleiteter Daten mit Rechten des ÖAV laut Projektautor",
                "attribution": ATTRIBUTION,
                "url": "https://github.com/skitourenguru/Routes/tree/" + COMMIT + "/Austria",
                "routeId": p["id"],
                "sacId": None,
                "hoehenmodell": "EU-DEM v1.1 (Copernicus), 25 m, über api.opentopodata.org",
            },
            "felder": {
                "name, ausgangspunkt.name, sacSkala, technischeSchwierigkeit": ("Name und Ausgangspunkt aus der Quelle; technische Stufe GESCHÄTZT aus der maximalen Steilheit (bis 30° → 1, bis 35° → 2, bis 40° → 3, darüber 4), da die Quelle keine Schwierigkeit enthält"
                    if estimated else "Quelle (Routendaten, Feld mdiff); technische Stufe aus der Skala abgeleitet"),
                "hoehenmeter, gipfelhoehe, ausgangspunkt.hoehe": "berechnet aus Höhenprofil (150 Punkte, EU-DEM)",
                "maxHangneigung, exposition": "berechnet aus EU-DEM an Stichprobenpunkten entlang der Spur (vier Nachbarpunkte je 25 m, ohne Gipfelbereich 60 m)",
                "dauerStunden, konditionelleSchwierigkeit": "Faustformel aus Höhenmetern und Strecke",
                "gletscher": f"Ersatzregel: Gipfel ab {ch.GLACIER_FALLBACK_M} m gilt als Gletschertour",
                "abfahrtscharakter": "nur gesetzt bei Gletscher oder ab 38° Steilheit, sonst keine Angabe",
                "frequentierung": "keine Angabe in der Quelle",
                "koordinaten": "aus EPSG:31287 umgerechnet (Lambert-Projektion, Datum MGI → WGS84)",
            },
        },
    }


def main():
    global LAND
    if len(sys.argv) > 1:
        LAND = sys.argv[1].upper()
    if LAND not in LANDS:
        sys.exit("Land angeben: AT, DE oder IT, z. B. python3 tools/import_oeav.py IT")
    cfg = LANDS[LAND]
    comps = {c["properties"]["id"]: c["properties"] for c in ch.cached_json("Austria_Compositions.geojson", RAW + "Austria_Compositions.geojson")["features"]}
    segs = ch.cached_json("Austria_Segments.geojson", RAW + "Austria_Segments.geojson")["features"]
    segments = {f["properties"]["id"]: f["geometry"]["coordinates"] for f in segs if f.get("geometry")}
    regions = [(pr, f) for pr in cfg["providers"] for f in ar.load_geojson(pr)["features"]
               if f["properties"].get("end_date") is None and f.get("geometry")]

    with open(ch.TOURS, encoding="utf-8") as f:
        tours = json.load(f)
    is_own = lambda t: t.get("land") == LAND and t.get("datenstatus", {}).get("art") == "Offene Daten" \
        and "skitourenguru/Routes/tree/" in t["datenstatus"].get("quelle", {}).get("url", "") and "/Austria" in t["datenstatus"]["quelle"]["url"]
    keep = [t for t in tours if not is_own(t) and t["id"] not in cfg["replace"].values()]

    target = cfg["target"]
    done, count, used = [], {b: 0 for b in target}, {t["id"] for t in keep}
    cands = cfg.get("candidates", CANDIDATES)
    order = list(cfg["replace"]) + [c for c in cands if c not in cfg["replace"]]
    estimate = cfg.get("estimate", False)
    built = 0  # Obergrenze: der freie Höhendienst erlaubt 1000 Abfragen pro Tag
    for rid in order:
        if all(count[b] >= target[b] for b in target):
            break
        p = comps.get(rid)
        if not p or (not estimate and not p.get("mdiff")):
            continue
        if not estimate:
            band = ch.technik(int(p["mdiff"]))
            if count[band] >= target[band]:
                continue
        first = segments[int(str(p["segments"]).split(",")[0])][0]
        lat, lon = mgi_lambert_to_wgs84(first[0], first[1])
        hit = next(((pr, f) for pr, f in regions if ar.point_in_geometry(lon, lat, f["geometry"])), None)
        if not hit:
            continue  # Startpunkt liegt in einem anderen Land
        if built >= 60:
            print("Obergrenze von 60 berechneten Routen erreicht.")
            break
        built += 1
        print(f"[{len(done) + 1}] {p['stop']} ({p['start']})", flush=True)
        try:
            tour = build(p, segments, {"id": hit[1]["properties"]["id"], "warndienst": hit[0]})
        except RuntimeError as e:
            print("   übersprungen:", e)
            continue
        if tour["maxHangneigung"] is None or tour["hoehenmeter"] < 200:
            print("   übersprungen: Höhenwerte unvollständig")
            continue
        band = tour["technischeSchwierigkeit"]
        if count[band] >= target[band]:
            print(f"   übersprungen: Stufe {band} schon voll")
            continue
        if tour["id"] in used:
            tour["id"] += "-" + ch.slug(p["start"])
        used.add(tour["id"])
        done.append(tour)
        count[band] += 1

    with open(ch.TOURS, "w", encoding="utf-8") as f:
        json.dump(keep + done, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"\nFertig ({LAND}): {len(done)} belegte Touren. Je Stufe: {count} (Ziel {target}).")
    for t in done:
        print(f"  {t['id']:30s} {t['hoehenmeter']:5d} Hm  {t['maxHangneigung']:2d}°  {','.join(t['exposition']):10s} "
              f"{(t['sacSkala'] or 'gesch.'):6s} Gipfel {t['gipfelhoehe']} m  Region={t['lawinenregion']['id']}")


if __name__ == "__main__":
    main()
