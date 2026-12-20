/**
 * Natural Earth 1:10m Land v5.1.1 (public domain), downloaded 2026-12-08.
 * https://naturalearth.s3.amazonaws.com/5.1.1/10m_physical/ne_10m_land.zip
 * SHA-256 e547d749445eaa0964aba76738090ec88f5e63c4585122170f98c67a7ea922dc. Clipped to [-8.2,56.9,-5.2,58.2].
 * Exterior land rings larger than 0.7 km²; simplified at 125 m in EPSG:27700,
 * transformed back to WGS84 and rounded to four decimals. This is regional cartography.
 * FS1259 is the Stulaigh site in the 07 Sep 2022 FHI report for case 2022-0418.
 * Scottish Government Aquadat register, OSGB east 82500 / north 824100, NF825241.
 * Geographic position identifies the registered site, without cage-level precision.
 * River plate is an original schematic based on the L01 NOAA life-history source.
 */
export const coastline = [[[-5.8522,56.9003],[-5.8522,56.9077],[-5.8801,56.922],[-5.8625,56.9337],[-5.8317,56.9971],[-5.8141,57.0095],[-5.786,57.0206],[-5.7552,57.0266],[-5.7293,57.0238],[-5.6883,56.9897],[-5.6586,56.9795],[-5.6256,56.9766],[-5.5713,56.9838],[-5.5233,56.9971],[-5.5233,57.004],[-5.5713,56.9933],[-5.5846,56.9971],[-5.6071,56.9885],[-5.6288,56.9919],[-5.6855,57.0096],[-5.68,57.0362],[-5.702,57.0449],[-5.7423,57.0381],[-5.7526,57.0406],[-5.7696,57.0498],[-5.7802,57.0517],[-5.7911,57.0593],[-5.7762,57.0758],[-5.7156,57.1201],[-5.6737,57.119],[-5.6459,57.1295],[-5.6208,57.1241],[-5.5784,57.1064],[-5.5583,57.1004],[-5.4598,57.0998],[-5.4474,57.1102],[-5.4308,57.1107],[-5.4004,57.1064],[-5.4004,57.1138],[-5.42,57.1207],[-5.5039,57.1127],[-5.5406,57.1064],[-5.5846,57.1337],[-5.6684,57.1477],[-5.6809,57.1579],[-5.6738,57.175],[-5.6388,57.2024],[-5.6256,57.2163],[-5.6442,57.2332],[-5.6201,57.2521],[-5.5782,57.2668],[-5.5437,57.2709],[-5.5116,57.2576],[-5.4801,57.237],[-5.4463,57.223],[-5.4072,57.2299],[-5.4072,57.2367],[-5.4488,57.2421],[-5.4581,57.2466],[-5.4729,57.2612],[-5.5019,57.2777],[-5.4889,57.2924],[-5.4648,57.3066],[-5.4407,57.3118],[-5.4407,57.3193],[-5.465,57.3249],[-5.4818,57.3167],[-5.4943,57.3044],[-5.5062,57.2982],[-5.5234,57.2952],[-5.5585,57.2814],[-5.5784,57.2777],[-5.5994,57.2792],[-5.6374,57.289],[-5.657,57.2913],[-5.7001,57.2836],[-5.7206,57.2845],[-5.7293,57.2982],[-5.702,57.3323],[-5.6938,57.3371],[-5.672,57.3444],[-5.6544,57.3539],[-5.6365,57.3398],[-5.6132,57.342],[-5.5013,57.371],[-5.4567,57.3935],[-5.4481,57.4217],[-5.4651,57.4239],[-5.4921,57.4088],[-5.5375,57.3739],[-5.5635,57.3631],[-5.5867,57.3651],[-5.6109,57.3714],[-5.64,57.3739],[-5.6156,57.3825],[-5.6071,57.3891],[-5.6196,57.4167],[-5.624,57.4164],[-5.64,57.408],[-5.7072,57.3598],[-5.7324,57.3528],[-5.7846,57.3486],[-5.8078,57.3549],[-5.8249,57.3944],[-5.8223,57.3935],[-5.8174,57.3952],[-5.8112,57.4012],[-5.8249,57.4155],[-5.8253,57.4289],[-5.8219,57.4355],[-5.8112,57.4422],[-5.859,57.4527],[-5.8612,57.4634],[-5.8705,57.4808],[-5.8727,57.4937],[-5.8522,57.5241],[-5.8515,57.5511],[-5.8471,57.5589],[-5.8317,57.5588],[-5.8392,57.5793],[-5.8214,57.5832],[-5.8036,57.5814],[-5.7864,57.5752],[-5.7326,57.5452],[-5.7156,57.5384],[-5.707,57.5423],[-5.6898,57.5279],[-5.6509,57.5126],[-5.64,57.5111],[-5.6536,57.5316],[-5.5815,57.5384],[-5.5403,57.5345],[-5.5168,57.5349],[-5.5127,57.5415],[-5.5431,57.5554],[-5.5884,57.561],[-5.6327,57.5577],[-5.6604,57.5446],[-5.6945,57.5663],[-5.6809,57.5793],[-5.7142,57.5827],[-5.7317,57.5983],[-5.7443,57.618],[-5.7628,57.634],[-5.7781,57.6374],[-5.7936,57.6386],[-5.8059,57.6426],[-5.8112,57.6551],[-5.8054,57.6672],[-5.785,57.6795],[-5.7908,57.6885],[-5.7908,57.696],[-5.7536,57.7075],[-5.7345,57.708],[-5.705,57.6901],[-5.6925,57.6911],[-5.682,57.6987],[-5.6741,57.7097],[-5.6852,57.7114],[-5.7089,57.7296],[-5.7205,57.7334],[-5.8038,57.7438],[-5.807,57.7546],[-5.8013,57.8004],[-5.8099,57.8206],[-5.8112,57.8332],[-5.8074,57.8439],[-5.7895,57.862],[-5.7765,57.8679],[-5.7511,57.8734],[-5.7248,57.8735],[-5.6986,57.8691],[-5.6741,57.8605],[-5.6779,57.8469],[-5.6748,57.8271],[-5.6604,57.7922],[-5.6505,57.7818],[-5.6374,57.7742],[-5.6221,57.7702],[-5.6058,57.7705],[-5.6179,57.7802],[-5.6256,57.7922],[-5.6033,57.7911],[-5.5846,57.7848],[-5.5912,57.8044],[-5.5853,57.8314],[-5.599,57.8469],[-5.6376,57.8664],[-5.6504,57.8778],[-5.64,57.8878],[-5.6477,57.889],[-5.6536,57.8947],[-5.6126,57.9288],[-5.5982,57.919],[-5.5873,57.9151],[-5.5505,57.9151],[-5.5563,57.8878],[-5.5279,57.8676],[-5.487,57.8559],[-5.455,57.8537],[-5.4612,57.8605],[-5.449,57.8691],[-5.4371,57.8977],[-5.4276,57.9083],[-5.4149,57.9081],[-5.3695,57.8975],[-5.3556,57.8913],[-5.3275,57.8733],[-5.2939,57.862],[-5.2216,57.8469],[-5.2363,57.8608],[-5.2475,57.867],[-5.2768,57.8742],[-5.3207,57.8985],[-5.3849,57.9141],[-5.3929,57.9182],[-5.3973,57.9289],[-5.3929,57.9356],[-5.3865,57.9364],[-5.379,57.9318],[-5.3717,57.9311],[-5.3662,57.9431],[-5.3472,57.9367],[-5.3192,57.9147],[-5.2974,57.9083],[-5.286,57.9088],[-5.2563,57.9151],[-5.2436,57.9129],[-5.2,57.8982],[-5.2,56.9],[-5.8619,56.9],[-5.8522,56.9003]],[[-6.7397,57.5006],[-6.7263,57.5114],[-6.7159,57.5142],[-6.7065,57.5109],[-6.6536,57.4687],[-6.6473,57.4595],[-6.6381,57.4533],[-6.62,57.4455],[-6.6068,57.4439],[-6.6125,57.4626],[-6.5995,57.4694],[-6.6313,57.4936],[-6.633,57.4975],[-6.6306,57.5018],[-6.6214,57.5039],[-6.6114,57.5122],[-6.5936,57.511],[-6.5641,57.5036],[-6.574,57.5217],[-6.5994,57.5375],[-6.6299,57.5485],[-6.6548,57.5521],[-6.6416,57.562],[-6.631,57.5768],[-6.6289,57.5911],[-6.6405,57.5998],[-6.6405,57.6073],[-6.6198,57.6072],[-6.5943,57.5905],[-6.5723,57.5825],[-6.5641,57.5588],[-6.5546,57.5525],[-6.5012,57.5355],[-6.4649,57.5125],[-6.4516,57.5133],[-6.4377,57.5172],[-6.4208,57.5179],[-6.4435,57.4881],[-6.4335,57.4865],[-6.4121,57.5014],[-6.4003,57.521],[-6.387,57.5173],[-6.3109,57.4626],[-6.3109,57.4694],[-6.3252,57.4831],[-6.3246,57.4968],[-6.3385,57.5095],[-6.373,57.5316],[-6.3896,57.5525],[-6.3859,57.5626],[-6.3724,57.5726],[-6.3599,57.593],[-6.3834,57.5929],[-6.4003,57.5998],[-6.3959,57.6135],[-6.4145,57.634],[-6.4157,57.6458],[-6.4134,57.6492],[-6.3666,57.6643],[-6.3599,57.6681],[-6.3453,57.6922],[-6.338,57.6992],[-6.3252,57.696],[-6.3143,57.6992],[-6.3109,57.7028],[-6.2933,57.686],[-6.2699,57.6755],[-6.2605,57.6686],[-6.2327,57.6414],[-6.188,57.6209],[-6.1689,57.6076],[-6.1584,57.5978],[-6.1539,57.5895],[-6.1447,57.52],[-6.1334,57.4763],[-6.147,57.4251],[-6.1525,57.4175],[-6.1789,57.4036],[-6.188,57.3944],[-6.1593,57.4074],[-6.1416,57.4108],[-6.1265,57.408],[-6.1179,57.3978],[-6.1235,57.3883],[-6.1401,57.3739],[-6.1352,57.3574],[-6.1057,57.3397],[-6.0992,57.3323],[-6.1066,57.3235],[-6.1403,57.3124],[-6.1539,57.3056],[-6.0682,57.3118],[-6.0454,57.3083],[-6.0411,57.3001],[-6.0529,57.291],[-6.0781,57.2845],[-6.0781,57.2777],[-6.0509,57.2792],[-6.0289,57.2853],[-6.0085,57.2868],[-5.9767,57.2703],[-5.9381,57.2709],[-5.9232,57.2669],[-5.9006,57.2429],[-5.8862,57.2421],[-5.8658,57.2571],[-5.8243,57.2562],[-5.7958,57.2718],[-5.7679,57.2774],[-5.7385,57.2773],[-5.7218,57.2646],[-5.6474,57.2646],[-5.6639,57.2398],[-5.6591,57.2225],[-5.663,57.2127],[-5.6909,57.1895],[-5.7273,57.1728],[-5.7423,57.1684],[-5.7821,57.1662],[-5.789,57.1595],[-5.7908,57.1374],[-5.8004,57.1237],[-5.8522,57.103],[-5.9189,57.0501],[-5.9349,57.0412],[-5.9534,57.0341],[-6.0067,57.0284],[-6.0208,57.0319],[-6.0304,57.0449],[-6.0273,57.0622],[-6.0002,57.0839],[-6.003,57.0996],[-5.9942,57.1046],[-5.9869,57.1182],[-5.9618,57.1422],[-5.9416,57.1548],[-5.8454,57.1815],[-5.8454,57.1883],[-5.873,57.18],[-5.9009,57.1755],[-5.9862,57.1746],[-5.9917,57.1772],[-5.9956,57.1957],[-6.0193,57.2176],[-6.0322,57.2265],[-6.044,57.2299],[-6.0354,57.2115],[-6.0235,57.1957],[-6.0408,57.1741],[-6.0509,57.1684],[-6.044,57.161],[-6.0563,57.1529],[-6.0738,57.1318],[-6.0886,57.1274],[-6.1014,57.1352],[-6.1129,57.1883],[-6.1265,57.1952],[-6.1401,57.1883],[-6.1475,57.1945],[-6.1645,57.2014],[-6.1743,57.202],[-6.1743,57.1957],[-6.1598,57.1876],[-6.1772,57.1812],[-6.3183,57.161],[-6.3183,57.1684],[-6.307,57.1739],[-6.2767,57.1957],[-6.2767,57.202],[-6.2953,57.2024],[-6.3131,57.1999],[-6.3456,57.1883],[-6.3647,57.2045],[-6.3798,57.2231],[-6.3595,57.2294],[-6.3456,57.2429],[-6.3914,57.2405],[-6.4082,57.2434],[-6.4555,57.2777],[-6.4661,57.2947],[-6.4792,57.3048],[-6.4822,57.3118],[-6.4362,57.3297],[-6.4164,57.3345],[-6.394,57.3323],[-6.3376,57.3015],[-6.3109,57.2982],[-6.3239,57.3114],[-6.3866,57.3398],[-6.4062,57.3515],[-6.4176,57.3528],[-6.4506,57.3465],[-6.463,57.3466],[-6.4486,57.3528],[-6.4486,57.3603],[-6.4759,57.3671],[-6.4658,57.37],[-6.463,57.3739],[-6.4722,57.3765],[-6.4789,57.3819],[-6.4808,57.3901],[-6.4759,57.4012],[-6.4908,57.399],[-6.5106,57.3856],[-6.5238,57.3808],[-6.5176,57.3989],[-6.5212,57.4079],[-6.5306,57.4155],[-6.5389,57.4023],[-6.5621,57.3955],[-6.5715,57.3876],[-6.5732,57.3761],[-6.5621,57.3579],[-6.5641,57.3466],[-6.5806,57.3388],[-6.6725,57.3559],[-6.696,57.3644],[-6.7148,57.3766],[-6.7317,57.417],[-6.7732,57.4341],[-6.7838,57.4564],[-6.7224,57.4564],[-6.7363,57.4652],[-6.7452,57.4759],[-6.7471,57.4879],[-6.7397,57.5006]],[[-7.0886,57.8334],[-7.0793,57.8127],[-6.9974,57.8537],[-6.9849,57.8649],[-6.9623,57.8688],[-6.9142,57.8679],[-6.9626,57.8878],[-6.9626,57.8947],[-6.9116,57.9106],[-6.8817,57.9143],[-6.8519,57.9106],[-6.8323,57.9021],[-6.8596,57.9152],[-6.8658,57.9213],[-6.847,57.9279],[-6.8391,57.9288],[-6.8391,57.9356],[-6.8971,57.9356],[-6.9108,57.9389],[-6.937,57.9534],[-6.9521,57.9567],[-7.0098,57.9553],[-7.0363,57.9606],[-7.0446,57.9765],[-7.0573,57.9709],[-7.0658,57.971],[-7.1128,57.9902],[-7.0718,58.0119],[-7.0519,58.0114],[-7.0519,58.0175],[-7.0582,58.025],[-7.0279,58.0275],[-6.9952,58.0338],[-6.9346,58.0523],[-7.0287,58.0384],[-7.0582,58.0386],[-7.0536,58.0478],[-7.0458,58.0526],[-7.0356,58.0539],[-7.024,58.0523],[-7.024,58.0585],[-7.0519,58.0585],[-7.035,58.0664],[-7.024,58.0796],[-7.0675,58.0627],[-7.0756,58.0622],[-7.1049,58.0948],[-7.1128,58.1001],[-7.1075,58.112],[-7.1132,58.1164],[-7.1219,58.1186],[-7.1265,58.124],[-7.1234,58.1367],[-7.1121,58.1455],[-7.1128,58.1553],[-7.1002,58.1594],[-7.093,58.1684],[-7.1128,58.1758],[-7.1128,58.182],[-7.0377,58.1846],[-7.0172,58.1894],[-7.0434,58.1959],[-7.0513,58.2],[-6.9319,58.2],[-6.9097,58.1798],[-6.8971,58.1721],[-6.8983,58.1567],[-6.8881,58.1359],[-6.8729,58.1169],[-6.8596,58.1069],[-6.8619,58.1214],[-6.8596,58.1348],[-6.8875,58.1684],[-6.8775,58.1722],[-6.8695,58.1894],[-6.8251,58.1954],[-6.8133,58.2],[-6.7895,58.2],[-6.7726,58.1955],[-6.7485,58.1829],[-6.7367,58.1684],[-6.7094,58.1894],[-6.738,58.2],[-6.3939,58.2],[-6.377,58.1735],[-6.3661,58.1621],[-6.378,58.1536],[-6.373,58.1411],[-6.3907,58.1335],[-6.4412,58.1274],[-6.4747,58.1052],[-6.4897,58.1001],[-6.4991,58.1004],[-6.5144,58.1061],[-6.5238,58.1069],[-6.5511,58.0932],[-6.6032,58.0856],[-6.6194,58.0864],[-6.6194,58.0796],[-6.5813,58.079],[-6.4513,58.0957],[-6.4206,58.1057],[-6.4071,58.1069],[-6.394,58.1018],[-6.3839,58.0918],[-6.3786,58.079],[-6.3798,58.066],[-6.3661,58.0585],[-6.3819,58.0489],[-6.4003,58.0455],[-6.3777,58.0388],[-6.3524,58.0386],[-6.4009,58.0073],[-6.4245,58.0039],[-6.5182,58.0126],[-6.5449,58.0175],[-6.5507,58.0101],[-6.5422,58.0057],[-6.5207,58.0008],[-6.5051,57.9925],[-6.4696,57.9869],[-6.4555,57.9765],[-6.4555,57.9697],[-6.465,57.9656],[-6.4897,57.9431],[-6.5076,57.936],[-6.5201,57.9366],[-6.5511,57.9431],[-6.5511,57.9356],[-6.5375,57.9288],[-6.5375,57.9213],[-6.5598,57.9152],[-6.5784,57.9172],[-6.5939,57.9249],[-6.6064,57.9356],[-6.6205,57.9545],[-6.6299,57.9567],[-6.635,57.9516],[-6.6296,57.9403],[-6.6125,57.9213],[-6.6194,57.9151],[-6.6512,57.9238],[-6.661,57.9288],[-6.6724,57.9462],[-6.6998,57.9762],[-6.7078,57.9896],[-6.7094,58.0039],[-6.6947,58.0301],[-6.6658,58.0447],[-6.6295,58.0509],[-6.592,58.0523],[-6.592,58.0585],[-6.6883,58.0585],[-6.6927,58.041],[-6.7161,58.025],[-6.7445,58.0105],[-6.764,58.0039],[-6.7509,57.993],[-6.7301,57.963],[-6.719,57.9567],[-6.7047,57.9532],[-6.674,57.9288],[-6.6885,57.9221],[-6.6957,57.9213],[-6.689,57.9149],[-6.6678,57.9083],[-6.661,57.8803],[-6.7429,57.8913],[-6.7777,57.9021],[-6.787,57.8988],[-6.8056,57.8803],[-6.764,57.8679],[-6.7367,57.8394],[-6.7419,57.8315],[-6.7556,57.8265],[-6.7735,57.8246],[-6.7912,57.8258],[-6.7912,57.8189],[-6.7838,57.8189],[-6.7838,57.8127],[-6.8061,57.8146],[-6.8527,57.8332],[-6.8596,57.8258],[-6.8391,57.8127],[-6.8612,57.7963],[-6.8875,57.7848],[-6.8733,57.778],[-6.894,57.7665],[-6.9551,57.7438],[-6.9735,57.7333],[-6.9808,57.7351],[-7.0316,57.7674],[-7.0414,57.7705],[-7.1019,57.8115],[-7.1128,57.8159],[-7.1246,57.8308],[-7.1251,57.8369],[-7.1094,57.8394],[-7.097,57.838],[-7.0886,57.8334]],[[-7.1711,57.6414],[-7.2159,57.6414],[-7.2159,57.634],[-7.1973,57.6313],[-7.1962,57.6272],[-7.2021,57.6209],[-7.2021,57.6135],[-7.1732,57.6147],[-7.1644,57.6099],[-7.1612,57.5964],[-7.1543,57.5873],[-7.1381,57.587],[-7.106,57.593],[-7.1256,57.5711],[-7.15,57.5617],[-7.2084,57.5588],[-7.2363,57.5521],[-7.2433,57.5561],[-7.2567,57.5725],[-7.2699,57.5705],[-7.3121,57.5521],[-7.3121,57.5446],[-7.2401,57.5446],[-7.1813,57.5539],[-7.1442,57.5485],[-7.1377,57.5451],[-7.1339,57.5384],[-7.1575,57.5111],[-7.1992,57.5127],[-7.2198,57.5108],[-7.2363,57.5036],[-7.2525,57.5103],[-7.2875,57.5088],[-7.3053,57.5111],[-7.3185,57.517],[-7.3381,57.5397],[-7.3462,57.5446],[-7.3376,57.5451],[-7.3183,57.5521],[-7.3512,57.5537],[-7.4116,57.5751],[-7.4424,57.5793],[-7.4559,57.5684],[-7.4629,57.5663],[-7.4709,57.5672],[-7.4994,57.575],[-7.5448,57.593],[-7.5448,57.5998],[-7.5222,57.6084],[-7.493,57.6454],[-7.4766,57.6619],[-7.4553,57.6555],[-7.3871,57.6619],[-7.3871,57.6551],[-7.3949,57.6544],[-7.4144,57.6483],[-7.3966,57.6353],[-7.3669,57.6514],[-7.3354,57.6761],[-7.3121,57.6885],[-7.3121,57.6824],[-7.3229,57.6748],[-7.3325,57.6619],[-7.2779,57.6496],[-7.2567,57.6483],[-7.2567,57.6551],[-7.2634,57.656],[-7.2773,57.6619],[-7.256,57.6669],[-7.2091,57.686],[-7.1817,57.6885],[-7.1692,57.6792],[-7.1654,57.6699],[-7.1715,57.6615],[-7.1891,57.6551],[-7.1728,57.6496],[-7.1426,57.6581],[-7.1294,57.6529],[-7.0926,57.6521],[-7.0741,57.6464],[-7.0651,57.634],[-7.0754,57.6284],[-7.0992,57.6073],[-7.1131,57.6087],[-7.1308,57.6235],[-7.1373,57.6271],[-7.1484,57.6293],[-7.1711,57.6414]],[[-7.353,57.2429],[-7.353,57.2367],[-7.2888,57.2259],[-7.2711,57.2163],[-7.2622,57.2009],[-7.2577,57.1798],[-7.2599,57.1598],[-7.2711,57.1479],[-7.2884,57.154],[-7.3076,57.1558],[-7.3462,57.1548],[-7.3462,57.1479],[-7.3284,57.1462],[-7.2925,57.1489],[-7.2773,57.1479],[-7.26,57.14],[-7.236,57.1212],[-7.2159,57.1201],[-7.2159,57.1138],[-7.2391,57.1005],[-7.3217,57.1099],[-7.353,57.0996],[-7.382,57.1184],[-7.3907,57.1291],[-7.4167,57.1816],[-7.4204,57.1977],[-7.4144,57.2094],[-7.4144,57.2163],[-7.4315,57.2294],[-7.4423,57.2346],[-7.4554,57.2367],[-7.435,57.2519],[-7.4219,57.2709],[-7.4149,57.2901],[-7.41,57.296],[-7.3971,57.2982],[-7.3897,57.312],[-7.4015,57.3424],[-7.4281,57.3876],[-7.4084,57.3956],[-7.3629,57.4079],[-7.353,57.408],[-7.2636,57.3739],[-7.2721,57.3703],[-7.2791,57.3699],[-7.2984,57.3739],[-7.2984,57.3671],[-7.2764,57.3647],[-7.2449,57.3485],[-7.2226,57.3466],[-7.2226,57.3398],[-7.2504,57.3319],[-7.2718,57.3375],[-7.2902,57.3474],[-7.3316,57.3609],[-7.3514,57.3767],[-7.3711,57.3876],[-7.394,57.3808],[-7.3757,57.3681],[-7.3705,57.3551],[-7.3632,57.3532],[-7.3462,57.3528],[-7.322,57.3466],[-7.3053,57.3323],[-7.2903,57.3283],[-7.2594,57.328],[-7.2438,57.3255],[-7.2118,57.3049],[-7.1954,57.3056],[-7.2003,57.291],[-7.2097,57.2855],[-7.2214,57.2821],[-7.2332,57.2743],[-7.2567,57.2367],[-7.2761,57.2318],[-7.353,57.2429]],[[-5.2045,57.9602],[-5.2167,57.9659],[-5.2489,57.9694],[-5.2632,57.9765],[-5.2926,57.9806],[-5.3339,58.0085],[-5.3594,58.0114],[-5.3519,58.0175],[-5.3669,58.0289],[-5.3866,58.0325],[-5.4276,58.0312],[-5.4139,58.0455],[-5.4139,58.0523],[-5.447,58.0844],[-5.4281,58.098],[-5.39,58.0922],[-5.3662,58.066],[-5.3443,58.0755],[-5.3008,58.0701],[-5.2768,58.0864],[-5.2831,58.0864],[-5.2781,58.0963],[-5.2788,58.1054],[-5.2905,58.1206],[-5.2768,58.1206],[-5.2768,58.1274],[-5.2974,58.1348],[-5.2841,58.1401],[-5.2555,58.1438],[-5.2421,58.1479],[-5.2421,58.1553],[-5.2751,58.1545],[-5.2908,58.1563],[-5.3048,58.1621],[-5.2974,58.1684],[-5.3131,58.1773],[-5.3315,58.182],[-5.3254,58.2],[-5.2,58.2],[-5.2,57.9539],[-5.2045,57.9602]],[[-6.4054,56.9805],[-6.4368,56.9985],[-6.4555,57.004],[-6.3953,57.0419],[-6.3642,57.0557],[-6.3252,57.0586],[-6.2729,57.0402],[-6.251,57.0266],[-6.2699,57.0176],[-6.2699,57.0102],[-6.2432,57.0102],[-6.2567,56.9738],[-6.276,56.9531],[-6.3036,56.944],[-6.3419,56.9419],[-6.3598,56.9473],[-6.3761,56.9712],[-6.4054,56.9805]],[[-7.2447,57.4497],[-7.2636,57.449],[-7.2582,57.4391],[-7.2497,57.4352],[-7.2264,57.4353],[-7.212,57.4322],[-7.2041,57.4254],[-7.2054,57.4186],[-7.2921,57.4047],[-7.3183,57.408],[-7.3961,57.434],[-7.4076,57.4456],[-7.4027,57.4643],[-7.3893,57.4799],[-7.3696,57.4893],[-7.3462,57.4899],[-7.3345,57.4851],[-7.3221,57.4829],[-7.3098,57.4841],[-7.2984,57.4899],[-7.2925,57.4853],[-7.2845,57.4829],[-7.2636,57.4831],[-7.2657,57.478],[-7.2711,57.4763],[-7.2625,57.4721],[-7.2363,57.4763],[-7.2021,57.4626],[-7.2084,57.4564],[-7.222,57.4609],[-7.2447,57.4497]],[[-7.4608,56.9432],[-7.4766,56.9419],[-7.5414,56.9487],[-7.5568,56.9531],[-7.5562,56.9626],[-7.5449,56.9723],[-7.5165,56.9812],[-7.5116,56.9916],[-7.514,57.0029],[-7.5243,57.0102],[-7.4999,57.0201],[-7.4757,57.023],[-7.4571,57.0316],[-7.4492,57.0586],[-7.4447,57.0585],[-7.435,57.0517],[-7.423,57.0501],[-7.4144,57.0449],[-7.4288,57.0277],[-7.435,57.0238],[-7.4028,57.0146],[-7.394,57.0102],[-7.382,56.9875],[-7.3735,56.9829],[-7.4024,56.9834],[-7.411,56.9797],[-7.4272,56.9686],[-7.4424,56.963],[-7.4368,56.9537],[-7.4453,56.9471],[-7.4608,56.9432]],[[-5.9956,57.4899],[-5.9956,57.4975],[-6.0098,57.5111],[-5.9933,57.507],[-5.9825,57.4975],[-5.9867,57.4822],[-6.0176,57.4182],[-6.0167,57.3876],[-5.9951,57.3637],[-5.9895,57.3473],[-6.0065,57.3398],[-6.0548,57.3264],[-6.0719,57.3323],[-6.0644,57.3466],[-6.0754,57.355],[-6.0771,57.3718],[-6.0691,57.4361],[-6.0616,57.4527],[-6.0455,57.4606],[-6.0167,57.4626],[-6.0167,57.4694],[-6.029,57.4794],[-6.0371,57.4899],[-6.0259,57.4962],[-6.0159,57.4968],[-5.9956,57.4899]],[[-5.9557,57.3216],[-5.9294,57.3072],[-5.9254,57.2917],[-5.9586,57.2845],[-5.9849,57.2904],[-6.0078,57.3036],[-6.0139,57.3175],[-5.99,57.3255],[-5.9557,57.3216]],[[-7.0092,57.8896],[-7.0446,57.9021],[-7.0481,57.8908],[-7.0552,57.8842],[-7.0655,57.881],[-7.0793,57.8803],[-7.0768,57.8907],[-7.0793,57.8947],[-7.0377,57.9163],[-7.0155,57.9219],[-6.9974,57.9151],[-6.9971,57.8935],[-7.0092,57.8896]],[[-6.5375,57.0728],[-6.5259,57.0671],[-6.5015,57.0637],[-6.4897,57.0586],[-6.5159,57.0507],[-6.5482,57.0476],[-6.5804,57.0484],[-6.6064,57.0517],[-6.5908,57.059],[-6.5563,57.0701],[-6.5375,57.0728]],[[-5.9683,57.5179],[-5.9837,57.5224],[-5.99,57.5329],[-5.9873,57.5463],[-5.9757,57.5588],[-5.9825,57.5663],[-5.9687,57.5766],[-5.9619,57.5773],[-5.9552,57.5725],[-5.968,57.5339],[-5.9683,57.5179]],[[-7.1802,57.7347],[-7.1612,57.737],[-7.152,57.7263],[-7.17,57.7152],[-7.199,57.708],[-7.2226,57.7097],[-7.1802,57.7347]],[[-6.2041,58.2],[-6.2153,58.1894],[-6.2336,58.1843],[-6.2474,58.1855],[-6.2767,58.1963],[-6.2936,58.1994],[-6.3382,58.1963],[-6.3567,58.2],[-6.2041,58.2]],[[-5.2216,57.9213],[-5.2216,57.9288],[-5.2019,57.9287],[-5.2,57.9304],[-5.2,57.9183],[-5.2216,57.9213]]];

// Regional plate uses a local equirectangular projection. Camera framing keeps its aspect ratio.
const region = {west: -8.15, east: -5.25, south: 56.98, north: 57.98};
const width = 600;
const height = 384;
const site = [-7.25889, 57.19730];
const islandCentre = [-7.325, 57.257];
const islandZoom = 2.75;
const readout = {
  region: "South Uist lies west of Skye.",
  island: "Inspectors visited Stulaigh on 7 September 2022."
};

function project([longitude, latitude]) {
  return [
    (longitude - region.west) / (region.east - region.west) * width,
    (region.north - latitude) / (region.north - region.south) * height
  ];
}

function landPath(ring) {
  return ring.map((position, index) => {
    const [x, y] = project(position);
    return (index ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
  }).join("") + "Z";
}

function coastalPlate() {
  const grid = [];
  for (let i = 0; i < 12; i++) {
    const [x] = project([-8.25 + i * .25, 57]);
    grid.push('<path d="M' + x + ' 0v384"/>');
  }
  for (let i = 0; i < 8; i++) {
    const [, y] = project([-7, 57 + i * .125]);
    grid.push('<path d="M0 ' + y + 'h600"/>');
  }
  return `
    <div class="wa-map-frame" role="group" tabindex="0" aria-label="Map of Stulaigh. Use plus or minus to zoom, Home to reset and End to focus the site.">
      <svg viewBox="0 0 600 384" role="img" aria-label="Regional map of the western Scottish islands showing Stulaigh on the eastern coast of South Uist.">
        <defs>
          <radialGradient id="wa-sea-tone" cx="48%" cy="50%" r="62%">
            <stop stop-color="#163e4e"/><stop offset=".64" stop-color="#0a2837"/><stop offset="1" stop-color="#06161f"/>
          </radialGradient>
          <linearGradient id="wa-land-tone" x2=".8" y2="1" gradientUnits="objectBoundingBox">
            <stop stop-color="#688172"/><stop offset="1" stop-color="#2c494a"/>
          </linearGradient>
          <pattern id="map-grain" patternUnits="userSpaceOnUse" width="6" height="6">
            <path d="M-2 5L5 -2 M1 8L8 1" stroke="#d7d9b4" opacity=".25" stroke-width=".55"/>
          </pattern>

        </defs>
        <rect width="600" height="384" fill="url(#wa-sea-tone)"/>
        <g class="wa-map-geography">
          <g fill="none" stroke="#46716b" stroke-width=".6" stroke-dasharray="1.4 5">${grid.join("")}</g>
          <g fill="none" stroke="#9ad2c5" opacity=".15" stroke-linejoin="round">
            <use href="#map-contour" stroke-width="7" opacity=".35"/><use href="#map-contour" stroke-width="3"/>
          </g>
          <path data-land id="map-contour" d="${coastline.map(landPath).join("")}" fill="url(#wa-land-tone)" stroke="#b0cdb6" stroke-linejoin="round" stroke-width=".85" vector-effect="non-scaling-stroke"/>
          <use href="#map-contour" fill="url(#map-grain)"/>
        </g>
        <g class="wa-map-names" fill="#e5eee8" font-family="Georgia,serif" font-size="19" font-style="italic">
          <g data-label="uist"><path d="M-20 -4h18" fill="none" stroke="#b5cdbd"/><text text-anchor="end" x="-24">South Uist</text></g>
          <text data-label="skye" text-anchor="middle">Skye</text>
          <text data-label="minch" fill="#b2d4c9" text-anchor="middle">Little Minch</text>
        </g>
        <g class="wa-map-mark" stroke="#9cdbc8" fill="#d0f1e3">
          <circle r="14" fill="#9cdbc8" fill-opacity=".13" stroke-opacity=".5" stroke-width=".8"/><circle r="7.8" fill="#071719" stroke-width="1.5"/><circle r="3.2"/><path d="M8 0h14" fill="none" stroke-width="1.5"/>
        </g>
        <g fill="#c4dcd1" font-family="system-ui,sans-serif" font-size="15">
          <g transform="translate(565 42)" fill="#e8edd8">
            <circle r="18" fill="#06161f" fill-opacity=".75" stroke="#a6c4b7" stroke-width=".7"/>
            <path d="M0 -16L-5 9L0 5L5 9Z M-12 0H12" stroke="#d2e7db" stroke-width=".8"/>
            <text y="-22" text-anchor="middle">N</text>
          </g>
          <path class="wa-map-scale-bar" fill="none" stroke="#c4dcd1" stroke-width="2"/>
          <text class="wa-map-scale-text" x="22" y="373"></text>
        </g>
      </svg>
      <button type="button" data-hotspot="site" class="wa-map-pin">Stulaigh</button>
      <button type="button" data-hotspot="map" class="wa-map-area">Coastal waters</button>
    </div>
    <div class="wa-map-footer">
      <div class="wa-map-actions">
        <div class="wa-map-switch" role="group" aria-label="Map extent">
          <button type="button" data-extent="region" aria-pressed="true" aria-label="Reset to regional view">Region</button>
          <button type="button" data-extent="island" aria-pressed="false" aria-label="Focus Stulaigh on South Uist">Stulaigh</button>
        </div>
        <div class="wa-map-zoom" role="group" aria-label="Map magnification">
          <button type="button" data-zoom="out" aria-label="Zoom out">−</button>
          <input type="range" min="0" max="1000" step="1" value="0" aria-label="Map zoom" class="wa-map-slider"/>
          <button type="button" data-zoom="in" aria-label="Zoom in">+</button>
        </div>
      </div>
      <p class="wa-map-reading" role="status" aria-atomic="true">${readout.region}</p>
    </div>
    <details class="wa-map-credit"><summary>Map sources and scale</summary>
      <p>Pinch the map with two fingers or hold Ctrl or Command while scrolling. Use the slider for continuous magnification. On the focused map, + and − zoom, Home resets the region, and End focuses Stulaigh. The scale bar follows the current view.</p>
      <p>The register places Stulaigh at grid reference NF825241 under site number FS1259. Zooming in shows its position along the island coast. Readings taken inside a pen would describe the water around the fish.</p>
      <p>Contains information from Scottish Government (Marine Scotland) licensed under the Open Government Licence v3.0. <a href="https://www.data.gov.uk/dataset/28c43af0-ed74-4072-bd5a-446a6da13fad/aquaculture-finfish-and-shellfish-farms-including-fishery-sites">Aquadat site register</a>.</p>
      <p>The generalised coastline comes from <a href="https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-land/">Natural Earth 1:10m Land</a>, version 5.1.1. The dataset is in the <a href="https://www.naturalearthdata.com/about/terms-of-use/">public domain</a>.</p>
    </details>`;
}

function enableMap(figure) {
  const select = selector => figure.querySelector(selector);
  const map = select(".wa-map-frame");
  const slider = select(".wa-map-slider");
  const zoomIn = select('[data-zoom="in"]');
  const zoomOut = select('[data-zoom="out"]');
  const geography = select(".wa-map-geography");
  const marker = select(".wa-map-mark");
  const pin = select(".wa-map-pin");
  const bar = select(".wa-map-scale-bar");
  const scaleText = select(".wa-map-scale-text");
  const caption = select(".wa-map-reading");
  const buttons = [...figure.querySelectorAll("[data-extent]")];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const island = project(islandCentre);
  const sitePoint = project(site);
  const names = [
    {node: select('[data-label="uist"]'), position: project([-7.335, 57.261]), angle: 0},
    {node: select('[data-label="skye"]'), position: project([-6.304, 57.366]), angle: 0},
    {node: select('[data-label="minch"]'), position: project([-6.97, 57.61]), angle: -22}
  ];
  let progress = 0;
  let frame = 0;

  function draw(value) {
    progress = value;
    const zoom = islandZoom ** value;
    const remaining = 1 - value;
    const cx = remaining ** 2 * width / 2 + 2 * remaining * value * island[0] + value ** 2 * sitePoint[0];
    const cy = remaining ** 2 * height / 2 + 2 * remaining * value * island[1] + value ** 2 * sitePoint[1];
    const dx = width / 2 - cx * zoom;
    const dy = height / 2 - cy * zoom;
    geography.setAttribute("transform", `translate(${dx} ${dy}) scale(${zoom})`);
    for (const {node, position, angle} of names) {
      const x = dx + position[0] * zoom;
      const y = dy + position[1] * zoom;
      node.setAttribute("transform", `translate(${x} ${y}) rotate(${angle})`);
      node.style.visibility = x < 22 || x > width - 22 || y < 30 || y > height - 30 ? "hidden" : "visible";
    }
    const x = dx + sitePoint[0] * zoom;
    const y = dy + sitePoint[1] * zoom;
    marker.setAttribute("transform", `translate(${x} ${y})`);
    pin.style.left = x / width * 100 + "%";
    pin.style.top = y / height * 100 + "%";

    // Recalculate the physical distance represented by a horizontal bar at the camera latitude.
    const latitude = region.north - cy / height * (region.north - region.south);
    const kmAcross = (region.east - region.west) / zoom * 111.32 * Math.cos(latitude * Math.PI / 180);
    const kilometres = kmAcross > 124 ? 20 : kmAcross > 80 ? 10 : 5;
    bar.setAttribute("d", `M22 345v6h${(kilometres / kmAcross * width).toFixed(2)}v-6`);
    scaleText.textContent = kilometres + " km";
    slider.value = String(Math.round(value * 1000));
    slider.setAttribute("aria-valuetext", zoom.toFixed(2) + " times regional magnification");
    zoomIn.setAttribute("aria-disabled", String(value >= 1));
    zoomOut.setAttribute("aria-disabled", String(value <= 0));
    figure.dataset.mapZoom = zoom.toFixed(3);
  }

  function position(value) {
    const target = Math.max(0, Math.min(1, value));
    draw(target);
    const extent = target === 0 ? "region" : target === 1 ? "island" : "custom";
    figure.dataset.mapExtent = extent;
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.extent === extent));
    const message = readout[extent] || "The registered site lies off the coast of South Uist.";
    if (caption.textContent !== message) caption.textContent = message;
    const description = extent === "island"
      ? "The map centres on the registered Stulaigh site off the east coast of South Uist."
      : extent === "region" ? "South Uist in the Outer Hebrides lies west of the Isle of Skye."
      : "The map shows the coast of South Uist around the registered Stulaigh site.";
    select(".wa-map-frame svg").setAttribute("aria-label", description);
  }

  function zoomTo(value) {
    cancelAnimationFrame(frame);
    position(value);
  }

  function choose(extent) {
    cancelAnimationFrame(frame);
    const initial = progress;
    const target = extent === "island" ? 1 : 0;
    const start = performance.now();
    const duration = Math.abs(target - initial) * 780;
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.extent === extent));
    function finish() {
      position(target);
    }
    function advance(now) {
      if (!figure.isConnected || reduced.matches || now - start >= duration) {
        finish();
        return;
      }
      const phase = (now - start) / duration;
      draw(initial + (target - initial) * phase * phase * (3 - 2 * phase));
      frame = requestAnimationFrame(advance);
    }
    if (reduced.matches || duration < 1) finish();
    else {
      figure.dataset.mapExtent = "moving";
      frame = requestAnimationFrame(advance);
    }
  }

  buttons.forEach(button => button.addEventListener("click", () => choose(button.dataset.extent)));
  const step = .125;
  zoomIn.addEventListener("click", () => zoomTo(progress + step));
  zoomOut.addEventListener("click", () => zoomTo(progress - step));
  slider.addEventListener("input", () => zoomTo(Number(slider.value) / 1000));
  map.addEventListener("keydown", event => {
    if (event.target !== map || event.ctrlKey || event.metaKey || event.altKey) return;
    switch (event.key) {
      case "+":
      case "=":
      case "ArrowUp": zoomTo(progress + step); break;
      case "-":
      case "_":
      case "ArrowDown": zoomTo(progress - step); break;
      case "0":
      case "Home": choose("region"); break;
      case "End": choose("island"); break;
      default: return;
    }
    event.preventDefault();
    event.stopPropagation();
  });
  map.addEventListener("wheel", event => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? map.clientHeight : 1;
    zoomTo(progress - event.deltaY * unit / 520);
  }, {passive: false});

  let pinch = null;
  const distance = touches => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
  map.addEventListener("touchstart", event => {
    if (event.touches.length !== 2) return;
    event.preventDefault();
    cancelAnimationFrame(frame);
    pinch = {distance: Math.max(1, distance(event.touches)), progress};
  }, {passive: false});
  map.addEventListener("touchmove", event => {
    if (!pinch || event.touches.length !== 2) return;
    event.preventDefault();
    const ratio = Math.max(1, distance(event.touches)) / pinch.distance;
    zoomTo(pinch.progress + Math.log(ratio) / Math.log(islandZoom));
  }, {passive: false});
  function releasePinch(event) {
    if (event.touches.length < 2) pinch = null;
  }
  map.addEventListener("touchend", releasePinch);
  map.addEventListener("touchcancel", releasePinch);
  choose("region");
}

function lifeHistoryPlate() {
  // A schematic catchment drawn in plan view. The unscaled banks, current lines
  // and hill hatching are visual guides and describe no specific location.
  const bankA="M-8 103C22 99 48 135 82 123S124 86 158 103S181 164 222 147S256 93 291 103S306 159 347 133S373 90 410 89S444 59 464 45Q491 29 476 -6";
  const bankB="M435 287C420 251 468 238 438 224Q435 211 409 181Q383 151 360 158C319 179 308 127 286 121S277 140 229 162S178 131 152 117S126 119 87 135S28 111 -8 115";
  const water=bankA+"H610V287H435"+bankB.slice("M435 287".length)+"Z";
  const contour=(path,index,dir)=>`<path d="${path}" transform="translate(${(Math.sin(index*.45)*index).toFixed(1)} ${dir*(3+index*5.5)})"/>`;
  const slopes=Array.from({length:24},(_,i)=>contour(bankA,i,-1)+contour(bankB,i,1)).join("");
  let seed=913;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const flecks=Array.from({length:200},()=>{
    const x=Math.round(425+random()*180),y=Math.round(random()*285);
    return `<path d="M${x} ${y}q4 -2 ${3+Math.round(random()*9)} 0"/>`;
  }).join("");
  const hatching=Array.from({length:440},()=>{
    const x=Math.round(random()*460),y=Math.round(random()*284);
    const dy=Math.round(3+random()*6);
    return `<path d="M${x} ${y}l-3 ${dy}"/>`;
  }).join("");
  return `
    <svg viewBox="0 0 600 280" role="img" aria-label="A schematic landscape follows wild Atlantic salmon from fresh water through an estuary to the Atlantic, then back to spawn.">
      <defs>
        <radialGradient id="wa-hills" cx=".37" cy=".28" r=".74"><stop stop-color="#385450"/><stop offset=".55" stop-color="#1b3e40"/><stop offset="1" stop-color="#102830"/></radialGradient>
        <linearGradient id="wa-habitat-water" x2="1" y2=".37">
          <stop stop-color="#6fbeb5"/><stop offset=".45" stop-color="#57a9ab"/><stop offset=".78" stop-color="#1f697e"/><stop offset="1" stop-color="#0d344c"/>
        </linearGradient>
        <linearGradient id="wa-banks" x2="0" y2="1">
          <stop stop-color="#001b25" stop-opacity=".7"/><stop offset=".34" stop-color="#112c30" stop-opacity="0"/>
          <stop offset=".64" stop-color="#112c30" stop-opacity="0"/><stop offset="1" stop-color="#061624" stop-opacity=".85"/>
        </linearGradient>
        <clipPath id="wa-water-edge"><path d="${water}"/></clipPath>
      </defs>
      <rect width="600" height="280" fill="url(#wa-hills)"/>
      <g fill="none" stroke="#aac7a4" stroke-width=".7" opacity=".19">${slopes}</g>
      <g fill="none" stroke="#b7bc91" opacity=".17">${hatching}</g>
      <g fill="none" stroke="#68aaa6" opacity=".76" stroke-linecap="round">
        <path stroke-width="2.1" d="M2 229Q22 206 39 213C65 223 54 173 84 179T128 110M191 -5C185 24 217 23 210 41S242 61 259 50S264 82 288 107M315 288C304 262 331 252 312 237S282 205 291 188S317 178 324 158"/>
        <path d="M16 235Q32 224 31 212M45 159Q52 180 71 181M78 211Q91 179 104 177M155 13Q177 41 210 37M249 -3Q226 26 238 53M282 16Q279 38 263 50M364 255Q336 261 314 241M221 229Q259 199 291 199"/>
      </g>
      <path d="${water}" fill="url(#wa-habitat-water)" stroke="#b8e8d8" stroke-width="1.7"/>
      <g clip-path="url(#wa-water-edge)" fill="none">
        <path d="${water}" stroke="#caf5ea" stroke-width="10" opacity=".16"/>
        <g stroke="#b7ede7" opacity=".32" stroke-width=".8">${flecks}</g>
        <g stroke="#cdfff1" opacity=".7" stroke-width="1.15">
          <path d="M-5 107C34 109 56 148 84 129S128 96 154 110S189 171 222 155S259 101 288 111S320 171 355 145S384 107 418 109Q443 113 482 83"/>
          <path d="M359 145Q385 130 409 141T497 164M387 118Q411 125 426 121T480 115M401 155Q428 177 435 198"/>
        </g>
      </g>
      <rect width="600" height="280" fill="url(#wa-banks)"/>
      <g font-family="Georgia,serif" font-size="22" font-style="italic" fill="#f8f5e9" style="text-shadow:0 1px 6px #071f2a">
        <text x="22" y="58">Fresh water</text><text x="461" y="69">Atlantic</text>
      </g>
      <g stroke="#cfefdd" fill="none" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
        <path d="M226 58Q302 40 386 58m-9-8 10 8-13 3"/>
        <path d="M350 220Q273 240 174 220m8 9-9-10 13-2"/>
      </g>
      <g fill="#eef7ec" font-family="system-ui,sans-serif" font-size="16" style="text-shadow:0 1px 6px #071f2a">
        <text x="219" y="33">Smolts move seaward</text>
        <text x="163" y="255">Adults return to spawn</text>
      </g>
      <text x="580" y="259" text-anchor="end" fill="#c1dce1" font-family="system-ui,sans-serif" font-size="13">Schematic</text>
    </svg>`;
}

const style = `<style>
  .wa-atlas, .wa-map-credit{--wa-deep:var(--paper);--wa-panel:var(--wash);--wa-text:var(--ink);--wa-muted:var(--muted);--wa-mint:var(--accent);--wa-rule:var(--line);color:var(--wa-text)}
  .wa-atlas{margin:0;width:100%;min-width:0;color-scheme:dark}
  .wa-atlas svg{display:block;width:100%;height:auto}
  #river-atlas{background:var(--paper)}
  #coast-map .wa-atlas{height:100%;position:relative;container-type:size;background:var(--wa-deep);--wa-map-footer:50px}
  .wa-map-frame{isolation:isolate;overflow:hidden;margin:auto}
  #coast-map .wa-map-frame{position:absolute;left:50%;top:calc(50% - var(--wa-map-footer)/2);transform:translate(-50%,-50%);width:min(100cqw,calc((100cqh - var(--wa-map-footer))*1.5625));touch-action:pan-y}
  .wa-map-frame{border:1px solid var(--line)}
  .wa-map-names{text-shadow:0 1px 2px #071719,0 0 8px #071719;letter-spacing:.02em}
  .wa-map-footer{position:absolute;inset:auto 0 0;height:var(--wa-map-footer);padding:4px 9px;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--wa-deep);color:var(--wa-muted)}
  .wa-map-actions,.wa-map-zoom,.wa-map-switch{display:flex;align-items:center;gap:8px}
  .wa-map-zoom{margin-left:6px}
  .wa-atlas button{font:500 clamp(.72rem,1.1vw,.88rem)/1.2 var(--sans,system-ui,sans-serif);color:var(--wa-muted);border:0;background:transparent;padding:0;cursor:pointer;letter-spacing:0}
  .wa-atlas .wa-map-switch button{min-height:36px;min-width:44px;position:relative}
  .wa-atlas .wa-map-switch button[aria-pressed=true]{color:var(--wa-mint)}
  .wa-atlas .wa-map-switch button[aria-pressed=true]::after{content:"";position:absolute;bottom:2px;left:12%;right:12%;height:2px;background:var(--wa-mint)}
  .wa-map-zoom button{min-width:34px;min-height:36px;font-size:1.1rem}
  .wa-map-zoom button[aria-disabled=true]{color:#829b94}
  .wa-map-zoom .wa-map-slider{width:clamp(42px,8cqw,82px);min-width:32px;height:32px;accent-color:var(--wa-mint)}
  .wa-atlas button:hover{color:var(--wa-text);text-decoration:underline;text-underline-offset:.23em}
  .wa-atlas button:focus-visible,.wa-map-credit summary:focus-visible,.wa-map-frame:focus-visible,.wa-map-slider:focus-visible{outline:2px solid var(--wa-mint);outline-offset:2px}
  .wa-map-frame:focus-visible,.wa-map-slider:focus-visible{outline-offset:-2px}
  .wa-map-reading{margin:0;font:normal clamp(.70rem,1vw,.81rem)/1.35 var(--sans,system-ui,sans-serif);text-align:right;max-width:34ch}
  .wa-atlas .wa-map-pin,.wa-atlas .wa-map-area{position:absolute;min-height:36px;padding:3px 4px;color:var(--wa-text);text-shadow:0 1px 4px #071719,0 0 8px #071719}
  .wa-atlas .wa-map-pin{transform:translate(12px,-50%);font-weight:650;text-decoration:underline;background:#0b2330e6;padding:.22em .55em;text-decoration-color:#76ac9e;text-underline-offset:.22em}
  .wa-atlas .wa-map-area{top:2.4%;left:2.4%;color:var(--wa-mint);text-decoration:underline;text-underline-offset:.22em}
  .wa-map-credit{font:normal .8rem/1.55 var(--sans,system-ui,sans-serif);color:var(--wa-muted);padding:.4rem 0}
  .wa-map-credit summary{cursor:pointer;width:fit-content;color:var(--wa-mint);text-decoration:underline;text-underline-offset:.2em}
  .wa-map-credit p{margin:.5rem 0;max-width:66ch}
  .wa-map-credit a{color:var(--wa-mint)}
  #coast-map .wa-map-credit{position:absolute;z-index:1;inset:auto 0 0;max-height:100%;box-sizing:border-box;overflow:auto;padding:.4rem .6rem;background:var(--wa-panel)}
  @container (max-width:510px){
    #coast-map .wa-map-footer{height:68px;display:grid;justify-content:stretch;gap:1px;padding:3px 7px}
    #coast-map .wa-map-frame{--wa-map-footer:68px}
    .wa-map-actions{justify-content:space-between}
    .wa-map-zoom .wa-map-slider{width:clamp(39px,17cqw,80px)}
    .wa-map-reading{text-align:left;max-width:none}
  }
</style>`;

export function renderAtlas(container, mode) {
  if (mode !== "river" && mode !== "coast") {
    container.replaceChildren();
    return;
  }
  const figure = document.createElement("figure");
  figure.className = "wa-atlas";
  figure.setAttribute("aria-label", mode === "river" ? "A wild Atlantic salmon moves between fresh water and the sea." : "The Scottish inspection took place at Stulaigh, off South Uist.");
  figure.innerHTML = style + (mode === "river" ? lifeHistoryPlate() : coastalPlate());
  container.replaceChildren(figure);
  if (mode === "coast") enableMap(figure);
}

