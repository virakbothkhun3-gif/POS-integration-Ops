// Server-only staff authentication directory (salted scrypt hashes; never import from src/).
export interface StaffAccountRecord {
  username: string;
  normalizedKey: string;
  slug: string;
  role: "admin" | "user";
  loginSalt: string;
  loginHash: string;
  fbSalt: string;
  authEmail: string;
}

export function normalizeUsernameKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/[.\s_-]+/g, " ").trim();
}

export const STAFF_ACCOUNTS: readonly StaffAccountRecord[] = [
  {
    "username": "CHHOEUN SEYHA",
    "normalizedKey": "chhoeun seyha",
    "slug": "chhoeun_seyha",
    "role": "user",
    "loginSalt": "7c36c381ce4fbc31d28d0e81f614603c",
    "loginHash": "5a472eba9216ba33d4eababb72096524ede7f37276717c1d7c8309053542e7ec",
    "fbSalt": "ce0d830273a6c851e801e6f348bafa53",
    "authEmail": "chhoeun_seyha.8ff4ee3f371379f5fab7dfd3@staff.pos-ops.local"
  },
  {
    "username": "SAY CHANMAKARA",
    "normalizedKey": "say chanmakara",
    "slug": "say_chanmakara",
    "role": "user",
    "loginSalt": "ea64d3be86d450e25703fa8094128aa3",
    "loginHash": "acd00bad11242ee31a8559a8b545e9e23a1523e37800c66ab175307649d97a21",
    "fbSalt": "e3cabeb7202ede103534b550f0cf44da",
    "authEmail": "say_chanmakara.588529038152c93a5427842c@staff.pos-ops.local"
  },
  {
    "username": "SAN CHANNARETH",
    "normalizedKey": "san channareth",
    "slug": "san_channareth",
    "role": "user",
    "loginSalt": "38c7a3e31061a61d22eb25f39b0b7234",
    "loginHash": "b358139e3dcc57218e2eb5020f24d72eee87e2a428a1245f3c4041852d4c58d4",
    "fbSalt": "32db46e58a888db777ffe10bbc287ed6",
    "authEmail": "san_channareth.ca88c09783e852e41e0fd759@staff.pos-ops.local"
  },
  {
    "username": "MANN VANNA",
    "normalizedKey": "mann vanna",
    "slug": "mann_vanna",
    "role": "user",
    "loginSalt": "5f0bb4ed543fb5842e71c91c992ea1c5",
    "loginHash": "58a28d3d07559df6ede1b13db603296bb37e791cdd6077739a731c7b1c590d7e",
    "fbSalt": "a76a994d6281ee98798668733c1120a2",
    "authEmail": "mann_vanna.9d9b6f00b01e1aba37487135@staff.pos-ops.local"
  },
  {
    "username": "KHUN VIRAKBOTH",
    "normalizedKey": "khun virakboth",
    "slug": "khun_virakboth",
    "role": "admin",
    "loginSalt": "02fc9de767724bf82404d70e55e239a4",
    "loginHash": "df9849c2310edffe1464b8a7c60a9caf247566a716201a18cf2bd7ea81e47cc2",
    "fbSalt": "0b572c10441cae5383b06abf969c7698",
    "authEmail": "khun_virakboth.a959460b5841552ddb98f8b4@staff.pos-ops.local"
  },
  {
    "username": "PECH SREYPICH",
    "normalizedKey": "pech sreypich",
    "slug": "pech_sreypich",
    "role": "user",
    "loginSalt": "75d8dc99384b99bfa78e4e2f4fea7681",
    "loginHash": "acf3daae0cc34be1ff20e7309febfbbaf3aa721278e96fa68e934d1511646995",
    "fbSalt": "bc83e77ac2c8497866cc01b60bc15568",
    "authEmail": "pech_sreypich.33eeca43ad7a73b9aa56b9a0@staff.pos-ops.local"
  },
  {
    "username": "SAM DARAK",
    "normalizedKey": "sam darak",
    "slug": "sam_darak",
    "role": "user",
    "loginSalt": "416bf9ea240b166cb6e9ae1be34ee2a0",
    "loginHash": "18b783f5cf59d8006cec269dec02d50eda4eea64e7a3160f43cef314d4ddbbc1",
    "fbSalt": "c92c65588d9b65ddb0cd60654fbbd61b",
    "authEmail": "sam_darak.6a6e95b6b8ca8f20a3cbb2d2@staff.pos-ops.local"
  },
  {
    "username": "CHHEUY SOPHANNA",
    "normalizedKey": "chheuy sophanna",
    "slug": "chheuy_sophanna",
    "role": "user",
    "loginSalt": "659fc70001320501d756af820c683950",
    "loginHash": "0c79dec3c802a1f5c98005d0a80b983b776335afa02b4ff3bab21c8eca3c2da4",
    "fbSalt": "1b3b7e75cc5b80240d5d63bc67af8bd1",
    "authEmail": "chheuy_sophanna.d3c61b1c8401138793de74bb@staff.pos-ops.local"
  },
  {
    "username": "HOUR SEANGHY",
    "normalizedKey": "hour seanghy",
    "slug": "hour_seanghy",
    "role": "user",
    "loginSalt": "66f3cf447a10efbebc22ccd91d0895e6",
    "loginHash": "e9e27a0f0b981bc114e407253d19feca14927665171ff4371c2147d2e8b2b992",
    "fbSalt": "4fd2b2287ce50f202c097776bb3071dc",
    "authEmail": "hour_seanghy.1ff70703ec350a93f36fb152@staff.pos-ops.local"
  },
  {
    "username": "TOUCH LEANGHENG",
    "normalizedKey": "touch leangheng",
    "slug": "touch_leangheng",
    "role": "user",
    "loginSalt": "02fde6c99f498b5c7c29e31b111da46d",
    "loginHash": "478412d4a3e2591d68ea064bf5284586fe75a6f0020d5dc15b637f8cbf864349",
    "fbSalt": "b55fc9dd70ee1f20739feb2c90f1310d",
    "authEmail": "touch_leangheng.b98b10ed8d2e7154ee0b946c@staff.pos-ops.local"
  },
  {
    "username": "VANN MONY",
    "normalizedKey": "vann mony",
    "slug": "vann_mony",
    "role": "user",
    "loginSalt": "68e48b762d9a96572d385a55ab9231d4",
    "loginHash": "1230e22fd4c24c91d0e57bd5ee91abe5905adf1deb2296dd7c1b65dd9ef35189",
    "fbSalt": "2ffdcbdbaede5215221ed3043a2f5262",
    "authEmail": "vann_mony.c1d3425b33716f032b050bef@staff.pos-ops.local"
  },
  {
    "username": "CHAN BORIN",
    "normalizedKey": "chan borin",
    "slug": "chan_borin",
    "role": "user",
    "loginSalt": "8db5d1dbc3a7faadf24f160c0833f53a",
    "loginHash": "a5696d8c311375ba76266eed80c6cf233ed428546509d398b92796ff9592d430",
    "fbSalt": "c274f473e6bdb0fc5f6ad4d7cffca96e",
    "authEmail": "chan_borin.4cad0204ea4995ac89fc64cd@staff.pos-ops.local"
  },
  {
    "username": "NGET SAVEN",
    "normalizedKey": "nget saven",
    "slug": "nget_saven",
    "role": "user",
    "loginSalt": "dcff1ae5e7cafdb2c02a7e9defb87480",
    "loginHash": "113445bec39cf48b0806d1898b883c414710565f1daaad022bbaae5c1858e778",
    "fbSalt": "1ec3525088bcd02864080318dd4c0b28",
    "authEmail": "nget_saven.1113e8e9f2c7a96f1e9e4d64@staff.pos-ops.local"
  },
  {
    "username": "LORM LIM",
    "normalizedKey": "lorm lim",
    "slug": "lorm_lim",
    "role": "user",
    "loginSalt": "e88b40c22eaef511dd3d81451519af13",
    "loginHash": "9d4d6ecc627966e36a442eb40c245e8fc0c201b830466b15f50631ca98568077",
    "fbSalt": "d2abe148caf1eb0f9e603ed7cba66e85",
    "authEmail": "lorm_lim.8bda0950f351e09b0f531aea@staff.pos-ops.local"
  },
  {
    "username": "CHHUM SOVANNARUM",
    "normalizedKey": "chhum sovannarum",
    "slug": "chhum_sovannarum",
    "role": "user",
    "loginSalt": "ca448cec6020166fa31b654730f52e5c",
    "loginHash": "98dae3d1a4c7a9beb1847a703717534dd9fad3d6053b93e60eb2e5613e036c42",
    "fbSalt": "c06d8ec6eac0e0fb97f5e086ce4f6e0a",
    "authEmail": "chhum_sovannarum.12deb81249ca7eb352bc982e@staff.pos-ops.local"
  },
  {
    "username": "YEUN SONITA",
    "normalizedKey": "yeun sonita",
    "slug": "yeun_sonita",
    "role": "user",
    "loginSalt": "c7741a8bec092e9cf62aed325ce9f59e",
    "loginHash": "425a96182dd734bd4c3bb71d3aa71be26f1f75dee0d57a5c005bb547838b87ad",
    "fbSalt": "2202ceff05a9d633514437015725b810",
    "authEmail": "yeun_sonita.0b657bf4ff36b924ddcb99df@staff.pos-ops.local"
  },
  {
    "username": "CHHENG KONGHEANG",
    "normalizedKey": "chheng kongheang",
    "slug": "chheng_kongheang",
    "role": "user",
    "loginSalt": "c21f45111f4528d6f27543d0efb25a7a",
    "loginHash": "c80d2c9ddb056d4d8dc88f13d63f1663a4a538c448635834b05b16490412044c",
    "fbSalt": "ac823ec3d2b5df0dd5fbbc7244dd3b50",
    "authEmail": "chheng_kongheang.7d9fc5d473e5a579f2c8c40f@staff.pos-ops.local"
  },
  {
    "username": "SOK PICHCHAMREUN",
    "normalizedKey": "sok pichchamreun",
    "slug": "sok_pichchamreun",
    "role": "user",
    "loginSalt": "c821919d61213cda0343ccf103b109b0",
    "loginHash": "d065bf43df53ed4803b3dd712db05d3f6d8e27a324d02359bdc42ccabfff1e2c",
    "fbSalt": "e77e439401f71348f231e9ab7499b591",
    "authEmail": "sok_pichchamreun.78c40c0168574ccefc1517c6@staff.pos-ops.local"
  },
  {
    "username": "KE SITHAT",
    "normalizedKey": "ke sithat",
    "slug": "ke_sithat",
    "role": "user",
    "loginSalt": "3ac9262f9e2800cf5ccadd71b07ee79b",
    "loginHash": "1dab4c43af16cb723ccb812a5bac2f01c9a81b7d77bc41cb0fe6d74334637835",
    "fbSalt": "fcfffd0a865d58e77d5f788f7d8d1eeb",
    "authEmail": "ke_sithat.cd50ecc34761e92ea4110cdc@staff.pos-ops.local"
  },
  {
    "username": "MOK CHANVOUCHENG",
    "normalizedKey": "mok chanvoucheng",
    "slug": "mok_chanvoucheng",
    "role": "user",
    "loginSalt": "5a256b4cd35d48a0aa3924881363fcd6",
    "loginHash": "d866f925993d2320e5c03ccec1fe7d35eb91f39b6eeaba7061477c30245f96c1",
    "fbSalt": "83a7539ba7b1469e6984caab8f4b8ba9",
    "authEmail": "mok_chanvoucheng.32a1ff34e216e2af2f9287b6@staff.pos-ops.local"
  },
  {
    "username": "CHHOEUN NARAT",
    "normalizedKey": "chhoeun narat",
    "slug": "chhoeun_narat",
    "role": "user",
    "loginSalt": "948555120f2441fa2c14b37cb48efe57",
    "loginHash": "3a99e43a9940b2dbfa368ebdb7217af9edd6721155131636a1167e68e5cac197",
    "fbSalt": "4ba33f65a63dbcb319904d4a99220815",
    "authEmail": "chhoeun_narat.ed782f4b5b2cb4fe521c0de7@staff.pos-ops.local"
  },
  {
    "username": "SAM BODALIN",
    "normalizedKey": "sam bodalin",
    "slug": "sam_bodalin",
    "role": "user",
    "loginSalt": "517d4f1ce296cf7b1cf34c012eeb477b",
    "loginHash": "a1dea1759be41bd4cd86196d41addd07920b5f872119dc6f56f3966666480f32",
    "fbSalt": "49d9cc50e5f87f4ccbd178207a03766a",
    "authEmail": "sam_bodalin.fcfad2a0ddf6219482802217@staff.pos-ops.local"
  },
  {
    "username": "CHHAY SIDETH",
    "normalizedKey": "chhay sideth",
    "slug": "chhay_sideth",
    "role": "user",
    "loginSalt": "8aa671f782744fd963c8902d210d5b1a",
    "loginHash": "44d49e7e312c6abd01ffd171351bd22e480d5a506afcf8a291db351e38c93715",
    "fbSalt": "eeb4a3c43fc3f5427e72db8754e65503",
    "authEmail": "chhay_sideth.c533d1fc53d581c1c899d79a@staff.pos-ops.local"
  },
  {
    "username": "HENG LITA",
    "normalizedKey": "heng lita",
    "slug": "heng_lita",
    "role": "user",
    "loginSalt": "bc51c0fae316c319e197b9dbb8470cca",
    "loginHash": "43854a91328f3a17fae2e6db32b93ff998844b230fdbedd8063d6b8104a912c1",
    "fbSalt": "bb103fe4ae52e403ff7a213fc3ba4ba1",
    "authEmail": "heng_lita.64ee2ba56372db9c7f6e62b7@staff.pos-ops.local"
  },
  {
    "username": "MOM CHANRACHNA",
    "normalizedKey": "mom chanrachna",
    "slug": "mom_chanrachna",
    "role": "user",
    "loginSalt": "56a274438bf6b3e88e54f3090556c171",
    "loginHash": "ccfd87b18613069989363a142de76deaf9e8af913984ed5f052de449858a6cc3",
    "fbSalt": "06ae2a5ff7a29a438c9d5e798a7f259e",
    "authEmail": "mom_chanrachna.aced7a22f872108f9aaa29db@staff.pos-ops.local"
  },
  {
    "username": "NGET MONIOUDOM",
    "normalizedKey": "nget monioudom",
    "slug": "nget_monioudom",
    "role": "user",
    "loginSalt": "07cf95876ce0f35750f2f8c189ed84dc",
    "loginHash": "572288fd72c59f5127f72b323aa81a6330bf9e9916918fb81c21607b63b2de9f",
    "fbSalt": "13417ed4ca031d52e68bb8c9829becd7",
    "authEmail": "nget_monioudom.894b403ec27c0ae81095c481@staff.pos-ops.local"
  },
  {
    "username": "KHON RITHY",
    "normalizedKey": "khon rithy",
    "slug": "khon_rithy",
    "role": "user",
    "loginSalt": "6364dc76089409a26fac432623785411",
    "loginHash": "e7c1abfadc4caa12fcc0d3d7f0238d143177c00a250be54517240d64395158a5",
    "fbSalt": "d18875971302c68fa011ccb22fcfc0e5",
    "authEmail": "khon_rithy.c8e0ddf9131e52e79c712922@staff.pos-ops.local"
  },
  {
    "username": "CHHIEN CHHIEVTHEAN",
    "normalizedKey": "chhien chhievthean",
    "slug": "chhien_chhievthean",
    "role": "user",
    "loginSalt": "d1e638cc2d5469eca1998e9356c36718",
    "loginHash": "404f9d61d87189f37d5464ddadd3ab2edac73a6fddba9acb8fe9d42a5c499376",
    "fbSalt": "4e6fc03f2b2e9e64c3e679d7802c10fc",
    "authEmail": "chhien_chhievthean.85461f392fe163b998fc4ae7@staff.pos-ops.local"
  },
  {
    "username": "KHORN LAKENATHAVREAK",
    "normalizedKey": "khorn lakenathavreak",
    "slug": "khorn_lakenathavreak",
    "role": "user",
    "loginSalt": "a72a5eb4622fc78680e2a54024ee046b",
    "loginHash": "ab83a4b18fcef2c486d6d31f0f0a2ac13b2a235c381fd4928ac69951892b1f79",
    "fbSalt": "a6c0981e8c149295e73f15354ade5cbb",
    "authEmail": "khorn_lakenathavreak.990b35b7bf1e1aae22420dd6@staff.pos-ops.local"
  },
  {
    "username": "OEUNG YONGCHHY",
    "normalizedKey": "oeung yongchhy",
    "slug": "oeung_yongchhy",
    "role": "user",
    "loginSalt": "88c179387763d988bdeefe76981fb704",
    "loginHash": "1440112d145c37ea57b3ce8617e9e50228089e87f33b2b729cdbe2e6b3f3f085",
    "fbSalt": "61d572ec472bc96882ae26c55f4ff7dd",
    "authEmail": "oeung_yongchhy.e3dd393ee7f382a83a70db76@staff.pos-ops.local"
  },
  {
    "username": "HEANG NEAVISAL",
    "normalizedKey": "heang neavisal",
    "slug": "heang_neavisal",
    "role": "user",
    "loginSalt": "e318096b814a137e51f46530cabb3d40",
    "loginHash": "3a7d2a81d2934071369c5dbcafc94dca710669f7c27c4a64c26abc7fcc693fad",
    "fbSalt": "982d4f15bcd52dcfb96c242174edd39b",
    "authEmail": "heang_neavisal.81aa1dbbcfc16ee988c02804@staff.pos-ops.local"
  },
  {
    "username": "NI OUDOMROTH",
    "normalizedKey": "ni oudomroth",
    "slug": "ni_oudomroth",
    "role": "user",
    "loginSalt": "f2c974bbf90c2c9c1d6dc12a0de1bf17",
    "loginHash": "164b0d50ce6e6ae989cae5168c71ba167936f1a0dae1b27ce6dbd3e4e29dfd6f",
    "fbSalt": "fc1ef9facbfac1292356a19a837bf86f",
    "authEmail": "ni_oudomroth.81fd6405f8df3a1976b04cfb@staff.pos-ops.local"
  },
  {
    "username": "NGET CHANRAKSMEY",
    "normalizedKey": "nget chanraksmey",
    "slug": "nget_chanraksmey",
    "role": "user",
    "loginSalt": "e4bf7ae11c7cdb4b02d62e8438c71923",
    "loginHash": "73dbfbeb8722ef22cae7230cf7c154e058fe031e6a5d12d4e40e34a00a553e1f",
    "fbSalt": "d58cc89ed64ed911e55bce34cd08ccbc",
    "authEmail": "nget_chanraksmey.8ddedd778699e653cae34229@staff.pos-ops.local"
  },
  {
    "username": "LENG ROTHANA",
    "normalizedKey": "leng rothana",
    "slug": "leng_rothana",
    "role": "user",
    "loginSalt": "e9330426cf99a3ab719366731435bcf2",
    "loginHash": "40e11ab6f4a4168d1d32ad394fe7451d0c078ecf2363ce3549d939b2cabd57a8",
    "fbSalt": "ebfb7329e7d57b5b8e78401926f4c0f4",
    "authEmail": "leng_rothana.025ea607e38c25f5fdba5a53@staff.pos-ops.local"
  },
  {
    "username": "BITH SOGIVON",
    "normalizedKey": "bith sogivon",
    "slug": "bith_sogivon",
    "role": "user",
    "loginSalt": "4a4a68338c7765197ebe6ffe7bbc2a1f",
    "loginHash": "c67314b7a907c9b2490503cc3fb531f6b38814192237104edab5733952720b62",
    "fbSalt": "34f05dde84e7e4d7c7e5eae251b3ca0a",
    "authEmail": "bith_sogivon.443ed87a48bd2b2955da32f6@staff.pos-ops.local"
  },
  {
    "username": "CHHORM SREYPUN",
    "normalizedKey": "chhorm sreypun",
    "slug": "chhorm_sreypun",
    "role": "user",
    "loginSalt": "56d6e0097ef27e04a2f73228f9cfa606",
    "loginHash": "22adaa6988f43e812b440f6a2c70dbdf0fee57060551b08987d8ff4874f1797b",
    "fbSalt": "b7aaf3bb8ff4192ce4a99749d52e91c7",
    "authEmail": "chhorm_sreypun.799ac3b3d758c6191692946c@staff.pos-ops.local"
  },
  {
    "username": "CHHEA CHHEA",
    "normalizedKey": "chhea chhea",
    "slug": "chhea_chhea",
    "role": "user",
    "loginSalt": "e2b419e692e10cd69249f991b155e0c4",
    "loginHash": "5e4e53f904d59aa5389771429f37bc6c9d27ef27f33465f88ccb8f3576a806aa",
    "fbSalt": "811f28a48ed4fa54b8c1bb56f0545490",
    "authEmail": "chhea_chhea.4a72cdec5735c251363fb023@staff.pos-ops.local"
  },
  {
    "username": "PHAL SOPHORN",
    "normalizedKey": "phal sophorn",
    "slug": "phal_sophorn",
    "role": "user",
    "loginSalt": "d3cc2dd32a417a8e94d1fde62fc191ae",
    "loginHash": "0a6af3b02b3095ea1836f6174cb9c14584b330720ec637c410f3da65b2281a42",
    "fbSalt": "7d2533090b009c69b7a3f9200a38883d",
    "authEmail": "phal_sophorn.0ffc5a57c7dd1e5f54469652@staff.pos-ops.local"
  },
  {
    "username": "SOK PHILIP",
    "normalizedKey": "sok philip",
    "slug": "sok_philip",
    "role": "user",
    "loginSalt": "4f24b227299cc70914b041180f2c6086",
    "loginHash": "7e9310c800b6f03d199d56ebcd1c414ab21de5eecbc30e89cdda2f92fa21855d",
    "fbSalt": "5afe8d5ccc8166cb836b6052d1fd5b08",
    "authEmail": "sok_philip.08a09854841a3e064c45a8ba@staff.pos-ops.local"
  },
  {
    "username": "SUN SOTHEARA",
    "normalizedKey": "sun sotheara",
    "slug": "sun_sotheara",
    "role": "user",
    "loginSalt": "7e79cc933d63abb041781f4016b36ce5",
    "loginHash": "ad177b1a90ee661319b40c415ab10a1eaac66e63ea9141aa1f5586166e98d6d8",
    "fbSalt": "126f7e05b10e63671846c4a3d715ce93",
    "authEmail": "sun_sotheara.343e4f3410ebeb20b2e5dc18@staff.pos-ops.local"
  },
  {
    "username": "HENG MENGLAY",
    "normalizedKey": "heng menglay",
    "slug": "heng_menglay",
    "role": "user",
    "loginSalt": "fc33db1025f3d422b78307ba5a9206d7",
    "loginHash": "f9425330a9922e8fd1989139f552b63e7206862c16b96e631efe8e56fa68e527",
    "fbSalt": "0718873940716fe9f915082f4dfcf792",
    "authEmail": "heng_menglay.0b1d21d334b9c9cc0aa9030d@staff.pos-ops.local"
  },
  {
    "username": "ON SOMNEANG",
    "normalizedKey": "on somneang",
    "slug": "on_somneang",
    "role": "user",
    "loginSalt": "4579bfa2c45c63564626272fd68dfb60",
    "loginHash": "177e7b0840dd4526324b83715268e13fbd8c490c9b9ca12c61c354ab72e8fdff",
    "fbSalt": "f7dfc5e0a32198755bfb5956bbae917f",
    "authEmail": "on_somneang.0029d20657651653371bd979@staff.pos-ops.local"
  },
  {
    "username": "SIREN BOTREY",
    "normalizedKey": "siren botrey",
    "slug": "siren_botrey",
    "role": "user",
    "loginSalt": "e8e21b732637729214e118e7572e20db",
    "loginHash": "23b1990cd04f2baa60a2d7a0a7d94ed90d75e86faef174306daa0cbb3d5ca01f",
    "fbSalt": "a1b1e6f47226dda12c6f80404e7379d3",
    "authEmail": "siren_botrey.88ca16c37edc4d7c23c39a18@staff.pos-ops.local"
  },
  {
    "username": "A CHANTHORL",
    "normalizedKey": "a chanthorl",
    "slug": "a_chanthorl",
    "role": "user",
    "loginSalt": "b7b745dacdf81ecff4c6eab1dba7b7a5",
    "loginHash": "261d32b01fd448b738d0436beeab1ff05360f3f3bd83e4b65698a2c7917a187f",
    "fbSalt": "fd3d051fd144771956651b30cf2463e5",
    "authEmail": "a_chanthorl.54485727fdfeaa5af658a5c3@staff.pos-ops.local"
  },
  {
    "username": "KIM SAMART",
    "normalizedKey": "kim samart",
    "slug": "kim_samart",
    "role": "user",
    "loginSalt": "73783fec740a147e87f879f356f1850b",
    "loginHash": "2a210c8f9ca1c8ef3d93a7f1df6f107b3edb722d95bb3175c1695b03e08273ce",
    "fbSalt": "82a0fd211dfa393743df12e88f2b1553",
    "authEmail": "kim_samart.5f43b4345aa6d6a5e6ad5303@staff.pos-ops.local"
  },
  {
    "username": "YIN OUN",
    "normalizedKey": "yin oun",
    "slug": "yin_oun",
    "role": "user",
    "loginSalt": "8a9c61a3630cc448a9c89823961144fa",
    "loginHash": "1fd506635cc52bc87579762c16ee089b4b022a12477b59f3668f22d4b7d3d9ef",
    "fbSalt": "be05f6d48e2df73de93e31833822941f",
    "authEmail": "yin_oun.9c23837af95c4bb4ce587cea@staff.pos-ops.local"
  },
  {
    "username": "VAN REAKSMEY",
    "normalizedKey": "van reaksmey",
    "slug": "van_reaksmey",
    "role": "user",
    "loginSalt": "3b386b588090402e8212099fef904044",
    "loginHash": "50cd419144c81f6bfd3bb1061cd06324ca3d81ecc47669e8a4f98bcd1d71eb41",
    "fbSalt": "2196e74a371dab36cfe279747d5e97af",
    "authEmail": "van_reaksmey.cb1c0e7e4d61908b15fca9ff@staff.pos-ops.local"
  },
  {
    "username": "TEP PHANITH",
    "normalizedKey": "tep phanith",
    "slug": "tep_phanith",
    "role": "user",
    "loginSalt": "0478b49202adc5befa02c05f88227423",
    "loginHash": "2e4b129eea986888570a82511ee5e754cc3e9f44f1a0cb4dc60396e66e3288a7",
    "fbSalt": "dc6c47516949228ca17c4ce8bb55b11b",
    "authEmail": "tep_phanith.8d682a92ed6a5dd64c7d59cc@staff.pos-ops.local"
  },
  {
    "username": "HON BUNHENG",
    "normalizedKey": "hon bunheng",
    "slug": "hon_bunheng",
    "role": "user",
    "loginSalt": "ef2bb21850bbdd2958cde90570281387",
    "loginHash": "7b5bb84e2482f1b1c00ff5b99db2a5c898e0c1dca645c610ea97abc5aa75fc75",
    "fbSalt": "25c725254591cb2231bb45af58c54740",
    "authEmail": "hon_bunheng.e969ae47d2a5309cd8595df0@staff.pos-ops.local"
  },
  {
    "username": "POV VEHA",
    "normalizedKey": "pov veha",
    "slug": "pov_veha",
    "role": "user",
    "loginSalt": "e0a7c49e5f46a3eda2267fe23a58c081",
    "loginHash": "244122a12e0ad01cdcb130800812c3f3f2470352089e018bcd459f34ae636dc5",
    "fbSalt": "f42f585abe3177aecd55f93c6635547b",
    "authEmail": "pov_veha.c3996ea5bdfeeb2f73e89e4d@staff.pos-ops.local"
  },
  {
    "username": "SEOUN CHETTRA",
    "normalizedKey": "seoun chettra",
    "slug": "seoun_chettra",
    "role": "user",
    "loginSalt": "ed4751296063b8427d19e5c8ff816486",
    "loginHash": "75c4ba9f5e398db540d5d47429f8780c98ba16ee08cc6f6b5c8f26ded9455192",
    "fbSalt": "a0220ec05685b1c3a9806fea5fcd9401",
    "authEmail": "seoun_chettra.41e9be00e5ab62509c557780@staff.pos-ops.local"
  },
  {
    "username": "RIN VIRAKTITSYA",
    "normalizedKey": "rin viraktitsya",
    "slug": "rin_viraktitsya",
    "role": "user",
    "loginSalt": "196029647f2c0e7773179b65866f35d2",
    "loginHash": "f2fd406502166961a40b72dd24c704959e262260178e6ef37bdab59e392229e0",
    "fbSalt": "f5de0510afd26a06c07916eb5cebc6e2",
    "authEmail": "rin_viraktitsya.057536b74891f030d8526fbf@staff.pos-ops.local"
  },
  {
    "username": "DOL KIMHENG",
    "normalizedKey": "dol kimheng",
    "slug": "dol_kimheng",
    "role": "user",
    "loginSalt": "8b1895cf5a235ef334502cc711924a44",
    "loginHash": "f64f0820e527dfe61956076bf9b9aee612e43d2ac159b6b0b6226e447e418004",
    "fbSalt": "aa3d68aa72325879dea3b02444ef7410",
    "authEmail": "dol_kimheng.53509ffd193537185789514c@staff.pos-ops.local"
  },
  {
    "username": "PHOEUN Phearun",
    "normalizedKey": "phoeun phearun",
    "slug": "phoeun_phearun",
    "role": "user",
    "loginSalt": "1015b64e20737b3036d385ba1b01c71e",
    "loginHash": "6fe8a4f13438511d73308a285c4feb8d42e997069582be940ebdd1a0a3183bbc",
    "fbSalt": "7db4f5f1c51164a77e27b11afaf134f4",
    "authEmail": "phoeun_phearun.9918b9ae49c8d0204cd30fc6@staff.pos-ops.local"
  },
  {
    "username": "YONG Sokleap",
    "normalizedKey": "yong sokleap",
    "slug": "yong_sokleap",
    "role": "user",
    "loginSalt": "0afbd041608ff1e18e5e4a5581b8990b",
    "loginHash": "6a73feed761428dd573938091e8d776c1383ecfdf6df1a1bb81c31908ba833fe",
    "fbSalt": "a7457be9e0a41b9d368110cf6a219db6",
    "authEmail": "yong_sokleap.9a3f2bb9c07eb277bf8dbce9@staff.pos-ops.local"
  },
  {
    "username": "SERREY SONITA",
    "normalizedKey": "serrey sonita",
    "slug": "serrey_sonita",
    "role": "user",
    "loginSalt": "be955d0175c1f5253c6f4a9a26e6b44a",
    "loginHash": "1a41e74eef3df0ccafdd9a58624eaee57c09f927a702d48a886773fb6b0a9939",
    "fbSalt": "ddf0ec66269fcf94ec8aaf7fb2519630",
    "authEmail": "serrey_sonita.33600f4d7a2f60c29f6c982f@staff.pos-ops.local"
  },
  {
    "username": "KEO SOKKHENG",
    "normalizedKey": "keo sokkheng",
    "slug": "keo_sokkheng",
    "role": "user",
    "loginSalt": "e0c2d5d4ae6578a9d37c20f85ac9871f",
    "loginHash": "c11df62ab3b6f7c0dde55840b6a29d02da111ad7d000a246897720f0fae30361",
    "fbSalt": "878532fee1830488fc2d182e02e927f7",
    "authEmail": "keo_sokkheng.4d192efcf2dbaba9bef8a1db@staff.pos-ops.local"
  },
  {
    "username": "YORNG DARA",
    "normalizedKey": "yorng dara",
    "slug": "yorng_dara",
    "role": "user",
    "loginSalt": "da23ad0e97dfcd82ad50ed551ae4eeed",
    "loginHash": "35b7d28684aeb7f5bee8a34c5f4cfcf1b846f5b2723818a0994bc9a4314d0510",
    "fbSalt": "e7f20161eab6f6549e90b63dd46984be",
    "authEmail": "yorng_dara.cfc78444cdc86c79ec993980@staff.pos-ops.local"
  },
  {
    "username": "KONG LYKA",
    "normalizedKey": "kong lyka",
    "slug": "kong_lyka",
    "role": "user",
    "loginSalt": "25da9986205bd04def107202f0d23a08",
    "loginHash": "99d1b1da121a76cba654154dce9edd14d16945f3077b335bd20304a6ca6c32e8",
    "fbSalt": "ae52c69c201faed4477bd21840cad786",
    "authEmail": "kong_lyka.e1f9a3d66560820270f448de@staff.pos-ops.local"
  },
  {
    "username": "KHA Srey Net",
    "normalizedKey": "kha srey net",
    "slug": "kha_srey_net",
    "role": "user",
    "loginSalt": "710e99c40151aa30c186437a56c58d63",
    "loginHash": "f8596e444a15dfe10e4115eaaa4c80ec248279566489f59a2e454210ba687150",
    "fbSalt": "d7c43475a02029c6ceb7b917a6581307",
    "authEmail": "kha_srey_net.b09ddc0e483dc2e2a56a3f19@staff.pos-ops.local"
  },
  {
    "username": "Chhen Punleu",
    "normalizedKey": "chhen punleu",
    "slug": "chhen_punleu",
    "role": "user",
    "loginSalt": "0bc47397575a97f2bc088a0c2a0a83ec",
    "loginHash": "711b2f62045834b4af374b6457ed76714c098d06627a910100e147b7a3a7da4a",
    "fbSalt": "e38bde92b299b484e9d75c1e10a8574d",
    "authEmail": "chhen_punleu.cfebeff1a5abf31b96dc5bc7@staff.pos-ops.local"
  },
  {
    "username": "Heang Hunorn",
    "normalizedKey": "heang hunorn",
    "slug": "heang_hunorn",
    "role": "user",
    "loginSalt": "d818f13d056188b227443e1dceadf008",
    "loginHash": "c442a663f65f71fed058d5ea63ff39a6c5ba946fab2ba0e4bcc14882bc617c1a",
    "fbSalt": "4258e3179193c1b7fd80f142489694b6",
    "authEmail": "heang_hunorn.66498d087efe9ed59eeff1ae@staff.pos-ops.local"
  },
  {
    "username": "Neang Chungheang",
    "normalizedKey": "neang chungheang",
    "slug": "neang_chungheang",
    "role": "user",
    "loginSalt": "33e7596cc684588d7f6311485146aa67",
    "loginHash": "24166fa708d1e4b7fdc771c333f02a986979d3decfbb1d631f173213e7d5f31b",
    "fbSalt": "ba8fcac5d5dde03211abadae60e6d41b",
    "authEmail": "neang_chungheang.817ce76cb6f026f8ab3f0682@staff.pos-ops.local"
  },
  {
    "username": "SAMATH Monyratanak",
    "normalizedKey": "samath monyratanak",
    "slug": "samath_monyratanak",
    "role": "user",
    "loginSalt": "760e77e990470da4dca3219738f4c0c1",
    "loginHash": "b51285b6622d6560ee4d325fdf6eebd68e69999ed01a0b0236468a0c2964a8a0",
    "fbSalt": "f870b27eb7bd1fa6f02d436fba964ed2",
    "authEmail": "samath_monyratanak.1e1d4aec7efcb194961ec08c@staff.pos-ops.local"
  },
  {
    "username": "Chub Karithy",
    "normalizedKey": "chub karithy",
    "slug": "chub_karithy",
    "role": "user",
    "loginSalt": "3eed176fbbdf743561c9b72b4fbe69f3",
    "loginHash": "512695a45b0fed8d211369234415a6dc922a779f43242c64c5e20da2b095555c",
    "fbSalt": "020a03e4a97276980f14f8c23c154fa3",
    "authEmail": "chub_karithy.5dbb4b64a315708e9ae41d79@staff.pos-ops.local"
  },
  {
    "username": "LY.Vanreth",
    "normalizedKey": "ly vanreth",
    "slug": "ly_vanreth",
    "role": "user",
    "loginSalt": "36a1256a886733333b38de4f229bda88",
    "loginHash": "c162a4f6146b62eaf068bc333512982c844b5819ea22d86a72a8ca3dbc3f4807",
    "fbSalt": "55e05e718b9643776fd620548a88217b",
    "authEmail": "ly_vanreth.1c64cd492576f8ef09524cc9@staff.pos-ops.local"
  },
  {
    "username": "HIEM.Rika",
    "normalizedKey": "hiem rika",
    "slug": "hiem_rika",
    "role": "user",
    "loginSalt": "acc199a8482a7c829850a139763468fc",
    "loginHash": "be51e3109e0cda19d9604ad743fd414b184674ce89f3bc62b45a513370d52a5c",
    "fbSalt": "1beba0ba64f3ad126e0164f2302732e0",
    "authEmail": "hiem_rika.d8c385f5df1e5c4331b42e33@staff.pos-ops.local"
  },
  {
    "username": "PENG.Panhapich",
    "normalizedKey": "peng panhapich",
    "slug": "peng_panhapich",
    "role": "user",
    "loginSalt": "473acac5fe3d6bcd1892eb95e11c8491",
    "loginHash": "6101960171491ac7ec7fea4baa406f4701cfde6e973bc9d35d20ddbcbbc518b8",
    "fbSalt": "0ed780fbd0d06baf101108db9f4f417a",
    "authEmail": "peng_panhapich.af6618c83cab9c7a9f2effd3@staff.pos-ops.local"
  },
  {
    "username": "Eng.SreyNich",
    "normalizedKey": "eng sreynich",
    "slug": "eng_sreynich",
    "role": "user",
    "loginSalt": "16984032d2a80ee4638371ff28f889ef",
    "loginHash": "905694fe9e6e878377a167bf85178a2afa10477b3efbd1626ad8a16757e1ddb5",
    "fbSalt": "54d315b1e8a10b36941ed8099dc49ffa",
    "authEmail": "eng_sreynich.6c29407fd883c491928e4d10@staff.pos-ops.local"
  },
  {
    "username": "Ou.Khemra",
    "normalizedKey": "ou khemra",
    "slug": "ou_khemra",
    "role": "user",
    "loginSalt": "42556be6caa992571a164d3e0398f0bc",
    "loginHash": "9697c14500c4b47f3f91c5d0990ec25677b1d0a3a1617fbfe95311c8515e28bd",
    "fbSalt": "e328460302e92a39542db893200b3cfb",
    "authEmail": "ou_khemra.919290bd16bd6e6be2b4149a@staff.pos-ops.local"
  },
  {
    "username": "MONG.Laiza",
    "normalizedKey": "mong laiza",
    "slug": "mong_laiza",
    "role": "user",
    "loginSalt": "3cba313d776bf07bda79b1908eb781fe",
    "loginHash": "3f8964b142b254020e3338d723cacc3faa47932e3d2f901d0b555a52c4044130",
    "fbSalt": "302488d2945944fc074162716cf995a9",
    "authEmail": "mong_laiza.c67aa0f27025e1933b0465d5@staff.pos-ops.local"
  },
  {
    "username": "YON.Dalin",
    "normalizedKey": "yon dalin",
    "slug": "yon_dalin",
    "role": "user",
    "loginSalt": "9e7146e06838ad1813ab53b42f3a195e",
    "loginHash": "d11da0302273aa991706a253ae956c18470366266fb1399f122e0892eb5d4a2f",
    "fbSalt": "50a5e6075e8c4687b9ba7a18a1a70e70",
    "authEmail": "yon_dalin.a8030ebac87dc96b0bf29568@staff.pos-ops.local"
  },
  {
    "username": "SUN.Chindamuny",
    "normalizedKey": "sun chindamuny",
    "slug": "sun_chindamuny",
    "role": "user",
    "loginSalt": "9a1ea6ea22faa183497b6b5dd717b128",
    "loginHash": "4ae08274c73acdf5c944c25175a1c8d2227e05bf7f4d387d2635c4f069e18a06",
    "fbSalt": "8c14c1f9eea6bceb8dd43c570bdcad0c",
    "authEmail": "sun_chindamuny.c7690672df294082d2842f92@staff.pos-ops.local"
  },
  {
    "username": "ARN Sotheara",
    "normalizedKey": "arn sotheara",
    "slug": "arn_sotheara",
    "role": "user",
    "loginSalt": "524222eaf53ad65af62eff26f555a631",
    "loginHash": "6da881ee48e61d5ecdf8f0bebf8ddcce3567f6bf9f3b5673d87468d6f16e3d4b",
    "fbSalt": "2c8bf9a6a0ab2bd91ac9f3ca1249ef68",
    "authEmail": "arn_sotheara.83adae000196194d037efa92@staff.pos-ops.local"
  },
  {
    "username": "SOEURK Chantrea",
    "normalizedKey": "soeurk chantrea",
    "slug": "soeurk_chantrea",
    "role": "user",
    "loginSalt": "2fefb2744b492c2b62c2bbf063f4fd48",
    "loginHash": "abd61e25dacaf7ccec7f8ebe91e0d830793d98cd80017400a77c18b3cd6df858",
    "fbSalt": "e634b606578865fc3bdf404fdfcc3efb",
    "authEmail": "soeurk_chantrea.1d2cf1d4d2ace35f5448740a@staff.pos-ops.local"
  },
  {
    "username": "PREAB YADA",
    "normalizedKey": "preab yada",
    "slug": "preab_yada",
    "role": "user",
    "loginSalt": "d9829a3afb846343eadc9fa5b63a5480",
    "loginHash": "a862de40e22e815ce424b43ec90d19a2862c32181d0bdedc8ea07cfaf27f0d12",
    "fbSalt": "55daa67db0ef4ba2b1956e807d6aa0d6",
    "authEmail": "preab_yada.05677c8f2a9495e667ae72fb@staff.pos-ops.local"
  },
  {
    "username": "HOR Tengmeng",
    "normalizedKey": "hor tengmeng",
    "slug": "hor_tengmeng",
    "role": "user",
    "loginSalt": "bd607326cf2a87f067ff512467ad06f1",
    "loginHash": "ff6abb00b69e93909227f4ca194f28205682ca9f68917b75b2275a591d0c887a",
    "fbSalt": "ddbd7227488c80b4310ecbc25822aec2",
    "authEmail": "hor_tengmeng.dc4a34d5dfc12d11041abd7e@staff.pos-ops.local"
  },
  {
    "username": "HAK Nimol",
    "normalizedKey": "hak nimol",
    "slug": "hak_nimol",
    "role": "user",
    "loginSalt": "e401927818441f2c16c6e596f8412e41",
    "loginHash": "eab6a7d30f98c6b60813c3884bce259fbd4c30dff940f679fd284d487631738b",
    "fbSalt": "e38b81449a69185576940f708905f4df",
    "authEmail": "hak_nimol.318895a288f2409c6f5862b4@staff.pos-ops.local"
  },
  {
    "username": "HOK Leangcheng",
    "normalizedKey": "hok leangcheng",
    "slug": "hok_leangcheng",
    "role": "user",
    "loginSalt": "8750260eb7ad758c731c802a771b8bac",
    "loginHash": "e435cf6aa7fe4be6da922dd840d1db545c284e843099572c1250e5a52d9bda76",
    "fbSalt": "9a9137e55ed6629516fed0b3981676be",
    "authEmail": "hok_leangcheng.50a0103f6c245cc1990cad6b@staff.pos-ops.local"
  },
  {
    "username": "CHEUNG Veythav",
    "normalizedKey": "cheung veythav",
    "slug": "cheung_veythav",
    "role": "user",
    "loginSalt": "d16bf33ec3c6a63480213fe4304a5c7a",
    "loginHash": "72a6afa40ae24b267b87e83dd5e8bb4a0d181486d372ea6551ea4d979947ec48",
    "fbSalt": "e58ae3cb668f4c9e9c5c7ca69d6534e9",
    "authEmail": "cheung_veythav.f53ff166c0c225b12cce51f9@staff.pos-ops.local"
  },
  {
    "username": "VEN Porp",
    "normalizedKey": "ven porp",
    "slug": "ven_porp",
    "role": "user",
    "loginSalt": "fae4f013b1df43ed1c7db155c6a028e2",
    "loginHash": "eb782909c7df9521e9e16ad45c16753906e4956b91b34984e3e46ae0a857b270",
    "fbSalt": "529a9523e55ad5dff2ebdefa6a49d310",
    "authEmail": "ven_porp.0431d1ef4c41feb7c65f2b2c@staff.pos-ops.local"
  },
  {
    "username": "KHORN Nita",
    "normalizedKey": "khorn nita",
    "slug": "khorn_nita",
    "role": "user",
    "loginSalt": "6f4799110946a3cc8ff47bd791780c12",
    "loginHash": "fe4eb25e8ad98a284da5923007d936a39aba986a48f51bb8d4d283baed2f274b",
    "fbSalt": "8e291a8a417a8ed04f8d2cb89974b075",
    "authEmail": "khorn_nita.bddbb95c08775dba84dfb067@staff.pos-ops.local"
  },
  {
    "username": "MEAK SreyMeas",
    "normalizedKey": "meak sreymeas",
    "slug": "meak_sreymeas",
    "role": "user",
    "loginSalt": "e9afae80ced1df88af03c83b00bebd53",
    "loginHash": "78aa17434be307d0ede733c0921bf29de75da366c7a5555cbe416a86b9e32bff",
    "fbSalt": "dae59c910760648af2f9c0668b268b73",
    "authEmail": "meak_sreymeas.a6e21aeea3be49d55131bc86@staff.pos-ops.local"
  },
  {
    "username": "Ly VannRong",
    "normalizedKey": "ly vannrong",
    "slug": "ly_vannrong",
    "role": "user",
    "loginSalt": "551121bddb7853477bc9630ade2ad6d2",
    "loginHash": "10a6fee4aea2d23f84149535e79dffb13defc6b73f9018f649a11a27e6aa894d",
    "fbSalt": "c15b2d6173a8a78ca13ccf4c27ce2d6a",
    "authEmail": "ly_vannrong.279dc2d9e2c69b1759a9c545@staff.pos-ops.local"
  },
  {
    "username": "RETH Rithvorn",
    "normalizedKey": "reth rithvorn",
    "slug": "reth_rithvorn",
    "role": "user",
    "loginSalt": "171b31c34bc0a0462f03c087d6208a13",
    "loginHash": "b0613df89a9b2217e1a6a0f89092dfb8b5cf4cd109710106263399e223f9f5e9",
    "fbSalt": "4f34b036a937d77df4bd78a242b2f8ab",
    "authEmail": "reth_rithvorn.3ba0db63b2704a4e09bf474a@staff.pos-ops.local"
  },
  {
    "username": "NEANG Sensamnang",
    "normalizedKey": "neang sensamnang",
    "slug": "neang_sensamnang",
    "role": "user",
    "loginSalt": "c0cde78c185d458d4612f40cc038bab9",
    "loginHash": "bcfa9702f48b354c3eabb72b3a93420bd81372d2d18336e7947412f07d37818c",
    "fbSalt": "b0a28caa90877f5a4b73fcf6127d85b9",
    "authEmail": "neang_sensamnang.c8c65af9fd49c7d37c976b74@staff.pos-ops.local"
  },
  {
    "username": "Phat Socheata",
    "normalizedKey": "phat socheata",
    "slug": "phat_socheata",
    "role": "user",
    "loginSalt": "c7617519903fa25ac7c5d2ec965fdd42",
    "loginHash": "613a19a77747445f184c150fcc529fffee9f98774d45152b9d91d41d2ba182fc",
    "fbSalt": "c76743785c952a9cbde865c7e6a1e6d4",
    "authEmail": "phat_socheata.22704c45af01ab69f548e786@staff.pos-ops.local"
  },
  {
    "username": "Seng Mean",
    "normalizedKey": "seng mean",
    "slug": "seng_mean",
    "role": "user",
    "loginSalt": "a61abee0ecf726a04f8d78663c821682",
    "loginHash": "f8a9428b00aab003a0f9d81800d8f886c143c296bc7771355b9c6d899d7366d6",
    "fbSalt": "de27cae1f7f4c590576d189ac85a62b0",
    "authEmail": "seng_mean.03123660510370a2816e00a4@staff.pos-ops.local"
  },
  {
    "username": "Horn.Prompiseth",
    "normalizedKey": "horn prompiseth",
    "slug": "horn_prompiseth",
    "role": "user",
    "loginSalt": "88bdc327c4751e7422b78f2a3c458e2a",
    "loginHash": "9b7860c669d3c5bf7d40e238538404572ef0d075bed2f61694b8c2b30a7ddaff",
    "fbSalt": "e8d8f1f72ac7439daf9c89f86d23bc03",
    "authEmail": "horn_prompiseth.ce67cb2f9327405fc72b05b4@staff.pos-ops.local"
  },
  {
    "username": "Mey.Sokchomroeun",
    "normalizedKey": "mey sokchomroeun",
    "slug": "mey_sokchomroeun",
    "role": "user",
    "loginSalt": "dbb1a382ba49c4bd7e000646392f00c7",
    "loginHash": "7d37b28658caea7889a1cc6552c2a217487f64e547a41f3b3c67ccd604b7ce84",
    "fbSalt": "61d8bbf7e47d6fee1bc9db53d4f8579b",
    "authEmail": "mey_sokchomroeun.0da78f46c839831cbe272058@staff.pos-ops.local"
  },
  {
    "username": "Khin Phannet",
    "normalizedKey": "khin phannet",
    "slug": "khin_phannet",
    "role": "user",
    "loginSalt": "a3c60b0392b3a0ed7783ba389ceef6bf",
    "loginHash": "dbcf41a7a6d8c3f0e8c6e3684300bcd3b42773f78e32acf93d1cbf2da4648b4d",
    "fbSalt": "bb1e8b42dd8980c380d3668ced9d52f8",
    "authEmail": "khin_phannet.f0456553737e4266aefa27b6@staff.pos-ops.local"
  },
  {
    "username": "Hor.Thearine",
    "normalizedKey": "hor thearine",
    "slug": "hor_thearine",
    "role": "user",
    "loginSalt": "fb78ecffc829ec7da84e940391577161",
    "loginHash": "bb4b9db3b09dff68a3ed9fdb2b08f5663dcef90daea7213895a7d35ce7c14ed8",
    "fbSalt": "ee40e0d94249a6fa78ca58201a799b3a",
    "authEmail": "hor_thearine.b30d33a043b6c0978d387998@staff.pos-ops.local"
  },
  {
    "username": "ly.bunchheang",
    "normalizedKey": "ly bunchheang",
    "slug": "ly_bunchheang",
    "role": "user",
    "loginSalt": "315b1c33b7bfc32c1bb262b04f9b1ed5",
    "loginHash": "9d62aa48b63cec8f1d1168d6db4fe574d415dd33e11bd6bd71ff3b6624fe7b64",
    "fbSalt": "234032abddccbec62ff6eb18b1afdbb6",
    "authEmail": "ly_bunchheang.a570d07f9d5a3d27cf363666@staff.pos-ops.local"
  },
  {
    "username": "KY Vibol",
    "normalizedKey": "ky vibol",
    "slug": "ky_vibol",
    "role": "user",
    "loginSalt": "823210943164e14c0fe0e0ad711b45e6",
    "loginHash": "8f7fa63cbbfed11c0e43b381f33533a69992e23eb0ff76d4c2e76aeda544d7d6",
    "fbSalt": "db927b6a39228483d76191d4c33c5edc",
    "authEmail": "ky_vibol.dca9226ad0e5a6c93437939d@staff.pos-ops.local"
  },
  {
    "username": "LY Limneang",
    "normalizedKey": "ly limneang",
    "slug": "ly_limneang",
    "role": "user",
    "loginSalt": "cc1695de6040565779089e0e6346198b",
    "loginHash": "8bb680e88a287d40a1466f017546bf5051280d93b9ba757b67869c68556f5d3e",
    "fbSalt": "350ca1712a171df53d69bf11a8b40182",
    "authEmail": "ly_limneang.3dc937113a4f4a436589b15f@staff.pos-ops.local"
  },
  {
    "username": "LI Piseth",
    "normalizedKey": "li piseth",
    "slug": "li_piseth",
    "role": "user",
    "loginSalt": "296849b3261bd995761277e99ca1c4da",
    "loginHash": "36a374cd3e0357c9ad2f525523e46809b9e758b9742d294fcfcb321eda025319",
    "fbSalt": "4fdd4c89ac2d2b11b31444fd609dbafd",
    "authEmail": "li_piseth.ac8dc1af212d5a53b06b0ae4@staff.pos-ops.local"
  },
  {
    "username": "KONG Sophanith",
    "normalizedKey": "kong sophanith",
    "slug": "kong_sophanith",
    "role": "user",
    "loginSalt": "c615fcd43934918e7a4b18f94fa1d34c",
    "loginHash": "fc2354c4e4be5997da636dbb86fd610219edbb7706f1c4052f44b5cc08f668fb",
    "fbSalt": "efa18328b7c39627630f10fe347874a9",
    "authEmail": "kong_sophanith.e60a45c12e33fe13cc7352e4@staff.pos-ops.local"
  },
  {
    "username": "SEAK Reasey",
    "normalizedKey": "seak reasey",
    "slug": "seak_reasey",
    "role": "user",
    "loginSalt": "875d025576cf243a3fd50982ff08662f",
    "loginHash": "193581346ed962eca517337b0a2fa32eaaae7f3baf7007f5ecde4b91a5cfcb6c",
    "fbSalt": "a5209ed53b79f6efdc7905df9e251144",
    "authEmail": "seak_reasey.b95298bc45f1243f19326b5b@staff.pos-ops.local"
  },
  {
    "username": "KOU Kanika",
    "normalizedKey": "kou kanika",
    "slug": "kou_kanika",
    "role": "user",
    "loginSalt": "d788e77ad8393e942980611006015691",
    "loginHash": "abdc02c2b1a2e2e6fad1127315268bb9afb1b8095aee2c3afa1ea47488b3d414",
    "fbSalt": "6635f72ac4fd9d8391bd4c42954934f5",
    "authEmail": "kou_kanika.117e48ab574c65ec4b8530a8@staff.pos-ops.local"
  },
  {
    "username": "PAT Sokre",
    "normalizedKey": "pat sokre",
    "slug": "pat_sokre",
    "role": "user",
    "loginSalt": "53d58d6c2b902d76384e3b9d66180ed3",
    "loginHash": "0e4f25e6893787778276d713fbacdc6c27df63aa01f48c65bded4fb8586c0299",
    "fbSalt": "ac02fbadbe4a3c07b5e68007c62fc267",
    "authEmail": "pat_sokre.24ae17d6d6994853147c2563@staff.pos-ops.local"
  },
  {
    "username": "SAM Chanrith",
    "normalizedKey": "sam chanrith",
    "slug": "sam_chanrith",
    "role": "user",
    "loginSalt": "d26193e2a46ce169effa0865f9ffb518",
    "loginHash": "5d7f3c5d823c85c23df132685f0ded7cbe7e6a3b34c6383afed4eaac2e253f2a",
    "fbSalt": "24219fc6c6221489193348c6a24b3bda",
    "authEmail": "sam_chanrith.f622e65e4517df3623e80881@staff.pos-ops.local"
  },
  {
    "username": "SEANG Soksan",
    "normalizedKey": "seang soksan",
    "slug": "seang_soksan",
    "role": "user",
    "loginSalt": "2a08b47404396f22162c8915aaee5def",
    "loginHash": "ae90c8558c200c1dffc95641ceb3fcef079ee7d6026c5ba270c70b3b37de87f5",
    "fbSalt": "42f75b4b5d7012c5dfe09967b056b816",
    "authEmail": "seang_soksan.1b7f62a6336b5f3a374a237f@staff.pos-ops.local"
  },
  {
    "username": "Sang Sopheary",
    "normalizedKey": "sang sopheary",
    "slug": "sang_sopheary",
    "role": "user",
    "loginSalt": "b4883a9044272f243d038999778bd787",
    "loginHash": "91e6344f815e2ff4514dd3950513eb2a18c08410280c91d80edbbe39899cd68c",
    "fbSalt": "ad40aa77d37bb191292771700848a15a",
    "authEmail": "sang_sopheary.8ca9058b55503cc8a5b21581@staff.pos-ops.local"
  },
  {
    "username": "SOK VIMEAS",
    "normalizedKey": "sok vimeas",
    "slug": "sok_vimeas",
    "role": "user",
    "loginSalt": "4cbf2fc4cc5ce640f45d675b1b791f49",
    "loginHash": "de600fcb22d6b4e04f72f81a0c4da53943d7edf111c9be24302745b48ea61771",
    "fbSalt": "874c97c5728a4350e1118847d1b6c6f3",
    "authEmail": "sok_vimeas.677cec63f36b92322dd99ffe@staff.pos-ops.local"
  },
  {
    "username": "Chhiv Sreypov",
    "normalizedKey": "chhiv sreypov",
    "slug": "chhiv_sreypov",
    "role": "user",
    "loginSalt": "518715bc2132f389e4e881210a6ecc05",
    "loginHash": "feae345a33ece0205b0c677e9110ab3d44a10064273f3dba7c5395d4550babd8",
    "fbSalt": "bf7698b310134d7ff795da7233c5fb8d",
    "authEmail": "chhiv_sreypov.c8b83d8e3418320a1a0ef56f@staff.pos-ops.local"
  },
  {
    "username": "Sen Laiheang",
    "normalizedKey": "sen laiheang",
    "slug": "sen_laiheang",
    "role": "user",
    "loginSalt": "bcaa9642e69e7b3ae6acc747688e33f3",
    "loginHash": "cb08a957a039198a4d8c3c39d5175f85469fc69ba5a229d50504fa9ad828cd05",
    "fbSalt": "8d5ebfcca777b6c29a173c776c59df8c",
    "authEmail": "sen_laiheang.ebc67b4274a9e0426e3b288f@staff.pos-ops.local"
  },
  {
    "username": "NAT Seakmeng",
    "normalizedKey": "nat seakmeng",
    "slug": "nat_seakmeng",
    "role": "user",
    "loginSalt": "3edb561da92654dd48c972c324c4c0da",
    "loginHash": "a22a5e005c509a5db865e7fcc57e9db5620005225ca516d70600e1fb26ba24f3",
    "fbSalt": "5e500740713a6c037d450232a60865eb",
    "authEmail": "nat_seakmeng.10f39e5c8df13951209780f3@staff.pos-ops.local"
  },
  {
    "username": "SAO Dara",
    "normalizedKey": "sao dara",
    "slug": "sao_dara",
    "role": "user",
    "loginSalt": "b38b7040385619554e5eceb327c95b23",
    "loginHash": "f3b936e60c76a320c5d2294d7efe249ba73007f7d4600e68b2080ec6ffef92f5",
    "fbSalt": "217aef045909afb9f8e43e8a40c05475",
    "authEmail": "sao_dara.8522cdaaeb67390892b90eb7@staff.pos-ops.local"
  },
  {
    "username": "Thoeun Raksa",
    "normalizedKey": "thoeun raksa",
    "slug": "thoeun_raksa",
    "role": "user",
    "loginSalt": "688e05f3bec06a7973702031304f7d4e",
    "loginHash": "59d46c9be410d4fd37655876e61617c396948dbc94e6cdebd30c52b1e529ee3d",
    "fbSalt": "98425a28bded4e5fa8e817fe12d672cd",
    "authEmail": "thoeun_raksa.83790e1194c49f0be81cdeff@staff.pos-ops.local"
  },
  {
    "username": "Long Narith",
    "normalizedKey": "long narith",
    "slug": "long_narith",
    "role": "user",
    "loginSalt": "7cd90d52636ca6f158f7f99b43e10ab6",
    "loginHash": "d12bcba09ae0beed64b76a5be110a4f99c98499faf0d06500a9109311c29bea3",
    "fbSalt": "54934e856d2fca8e66af0cb58bcd55c7",
    "authEmail": "long_narith.1e8e2905304be633ba8560fa@staff.pos-ops.local"
  },
  {
    "username": "KHIN Darong",
    "normalizedKey": "khin darong",
    "slug": "khin_darong",
    "role": "user",
    "loginSalt": "c8e2beeec84688b7f87a4fecdddce917",
    "loginHash": "ed787fab938ee29bf5068399fd314203f3cb278bfc2a55eba0fd8be4fb0d0dcd",
    "fbSalt": "9cf336d75153a67e887e7a32d048a702",
    "authEmail": "khin_darong.5aad4c3119c8162092e157e4@staff.pos-ops.local"
  },
  {
    "username": "SOY Sothearoth",
    "normalizedKey": "soy sothearoth",
    "slug": "soy_sothearoth",
    "role": "user",
    "loginSalt": "8a1002559bf8f99ed299920ff2236a47",
    "loginHash": "0e2a6aec28b4f772c8c186479276e92441aef74afdafcfb14367fe99b42ad7a2",
    "fbSalt": "71fd56eedb7e7a54d08aa61bd6d2e0eb",
    "authEmail": "soy_sothearoth.ae9bdf2503c6b5563b35aea6@staff.pos-ops.local"
  },
  {
    "username": "PEN Nesa",
    "normalizedKey": "pen nesa",
    "slug": "pen_nesa",
    "role": "user",
    "loginSalt": "9a6c19b33c63e757b9446729daf23fb1",
    "loginHash": "ed35e84b127ef66fac48554edc9f55fe7469b605766334987e4a7d9d75cbbf9e",
    "fbSalt": "f2d236e2a89796b90526f08de5a75332",
    "authEmail": "pen_nesa.38045e0066147aa55d75e083@staff.pos-ops.local"
  },
  {
    "username": "AN Sreymom",
    "normalizedKey": "an sreymom",
    "slug": "an_sreymom",
    "role": "user",
    "loginSalt": "d77ea3bf8b5bdcae7640edff717bd4cb",
    "loginHash": "b766712b5cf3ac5a854a311c85d367c02e875a70e6f6ea540db0fd6744e760cf",
    "fbSalt": "2eaf32d52ed06d780e2b0c98ec1f5a14",
    "authEmail": "an_sreymom.b35c1ccf2381f1bd6a09c938@staff.pos-ops.local"
  },
  {
    "username": "Khemkann Chorponreangsey",
    "normalizedKey": "khemkann chorponreangsey",
    "slug": "khemkann_chorponreangsey",
    "role": "user",
    "loginSalt": "45a77840e45f4468361e86d2eff86ed6",
    "loginHash": "8a9b885184cce571f78c987e38d1e34e1757a154e1d75a4dedd8639fa92467e1",
    "fbSalt": "72809179c13a6729c775b264a1e56992",
    "authEmail": "khemkann_chorponreangsey.b29b2ebbd4d7cf521ed02012@staff.pos-ops.local"
  },
  {
    "username": "Ngounhas Sokvisoth",
    "normalizedKey": "ngounhas sokvisoth",
    "slug": "ngounhas_sokvisoth",
    "role": "user",
    "loginSalt": "59b84b64dcbbb97e497cffaeba268a6c",
    "loginHash": "1941d7f81189bf083e38b1e26d47f55b15d8566d21c6494323ef8a575a38f463",
    "fbSalt": "9c24ea70d3e7f14b2d600b6716ace913",
    "authEmail": "ngounhas_sokvisoth.ab940a4ff4a19a902893c761@staff.pos-ops.local"
  },
  {
    "username": "PHAL Kanan",
    "normalizedKey": "phal kanan",
    "slug": "phal_kanan",
    "role": "user",
    "loginSalt": "951459732c3989a15a44aaea61423296",
    "loginHash": "48426d47b4550737c024bfb80806a8f7e94bf58d9a4b36e400b98f6e02ef0194",
    "fbSalt": "2783e9d4b89fa25c9d7032bed8288d29",
    "authEmail": "phal_kanan.51a664f459dcd628bd67ce5a@staff.pos-ops.local"
  },
  {
    "username": "Yong Sreypov",
    "normalizedKey": "yong sreypov",
    "slug": "yong_sreypov",
    "role": "user",
    "loginSalt": "53b542191fa39d1cdf9fcce69df28ffc",
    "loginHash": "1b585c1d22a1f09e1572dfc1c5bf53143a103e86f12da3e6494fd2a6407d1e29",
    "fbSalt": "0aaffeb359ba4f1c31914cb8a2063583",
    "authEmail": "yong_sreypov.ec27c03bba8d8776c8a5355a@staff.pos-ops.local"
  },
  {
    "username": "NEUN Veasna",
    "normalizedKey": "neun veasna",
    "slug": "neun_veasna",
    "role": "user",
    "loginSalt": "d90160c0d662afc57432fce9d71987d8",
    "loginHash": "f3966e12224d8bbbb2fc53ddf32e47dcc4a733c426bd05224b51f55d5dafd843",
    "fbSalt": "6fd63dfe3683ea0325ba3c0ccd34c737",
    "authEmail": "neun_veasna.87c11c4c85303d04a90c96ea@staff.pos-ops.local"
  },
  {
    "username": "CHHAT Soriya",
    "normalizedKey": "chhat soriya",
    "slug": "chhat_soriya",
    "role": "user",
    "loginSalt": "3904e86e058d122589ff68ce10232b27",
    "loginHash": "4eacc81002f3e2c9af192460820bfd81c4a5dd065c1f3d5894ca3e3af25b13a1",
    "fbSalt": "3e9069f588e89420079899b23acd3fd0",
    "authEmail": "chhat_soriya.63c1a7d0362bf69a32dadd7d@staff.pos-ops.local"
  },
  {
    "username": "CHAK Sreinich",
    "normalizedKey": "chak sreinich",
    "slug": "chak_sreinich",
    "role": "user",
    "loginSalt": "7898a9e9eb9ab73fedb66ff1ae89c5a3",
    "loginHash": "0cdea260a3a55df2f19bda84ae566a97ad1d3974f984c94b1eed7158d99cd97d",
    "fbSalt": "313093b434823e4888f3fd417840f8b6",
    "authEmail": "chak_sreinich.2de4538b0f73e609b24edf21@staff.pos-ops.local"
  },
  {
    "username": "PHORN Sreykeo",
    "normalizedKey": "phorn sreykeo",
    "slug": "phorn_sreykeo",
    "role": "user",
    "loginSalt": "6f84915464257985332848435ff687c7",
    "loginHash": "7ba9e71ef205615a5722295f1eb0d2e0429ead06e312bcfbbd4b45e22fd7cc9b",
    "fbSalt": "9d15540d3c1ff3c2b61d0e54ed34fa6f",
    "authEmail": "phorn_sreykeo.c8845f717dc59a62afab5f0c@staff.pos-ops.local"
  },
  {
    "username": "Chhorn Sohoung",
    "normalizedKey": "chhorn sohoung",
    "slug": "chhorn_sohoung",
    "role": "user",
    "loginSalt": "3c584aa659db0cc06ab366cf8622d760",
    "loginHash": "ad55ed54aaf2bbef1066ee5c6cff2df2bf3e68e7dce1bb7e5902be6a1f704ee5",
    "fbSalt": "3dca6009a90d359a4498423f9021aa05",
    "authEmail": "chhorn_sohoung.766c0e38c2428e9820c1bc6b@staff.pos-ops.local"
  },
  {
    "username": "LIM Sokhong",
    "normalizedKey": "lim sokhong",
    "slug": "lim_sokhong",
    "role": "user",
    "loginSalt": "88c5a8f3b2701919ab2e1ba85b04e3a8",
    "loginHash": "6d5a514f9455b2bbf3673c9515cbdf29f9db11a0634ea31807222bb116ab7e2b",
    "fbSalt": "85b0cececd239b1c00ffb220613f1e83",
    "authEmail": "lim_sokhong.3c38d97f96e79d49122a07ec@staff.pos-ops.local"
  },
  {
    "username": "KHON Samnang",
    "normalizedKey": "khon samnang",
    "slug": "khon_samnang",
    "role": "user",
    "loginSalt": "3d00f7c9eb61dc07aa3e1931dc294afa",
    "loginHash": "6797489a296554b349bb91dc1fd7a0e5f31edeb28260068a2b0e387ffa46516f",
    "fbSalt": "509469a4cf9645d3554bcdd41c6d3562",
    "authEmail": "khon_samnang.03e56e7eed24e7dd4098d092@staff.pos-ops.local"
  },
  {
    "username": "May Vandy",
    "normalizedKey": "may vandy",
    "slug": "may_vandy",
    "role": "user",
    "loginSalt": "3367c225bcfb170c42844e4f9816dcf1",
    "loginHash": "d5222db2fde1ee8ef2b8e0252f7d382525aa3c5887fae622b992c7ff04e0fee1",
    "fbSalt": "b3574f7fb89bb2e6eb2fedf6893bbaf8",
    "authEmail": "may_vandy.72adc32f2c224333fad6545e@staff.pos-ops.local"
  },
  {
    "username": "SOK Nary",
    "normalizedKey": "sok nary",
    "slug": "sok_nary",
    "role": "user",
    "loginSalt": "9cb13e8ec1f0ca53278e6d56000ef442",
    "loginHash": "6296c9c4fbb5120c51b8a23694a1d9d08eb6e1eaba603059c34307b653a60bbe",
    "fbSalt": "2a76040c838040a1d918fbd63780c58c",
    "authEmail": "sok_nary.3482ce13ae933bcfaaba77cc@staff.pos-ops.local"
  },
  {
    "username": "Sorn Cheatta",
    "normalizedKey": "sorn cheatta",
    "slug": "sorn_cheatta",
    "role": "user",
    "loginSalt": "99a6510edd0617cae5398e0eb2516321",
    "loginHash": "a3f2b88514d1bf057035bcaaec6d6b9ee2661ccc01a2fdcc7b40b0f03032ad52",
    "fbSalt": "e6c687f70296fc0a275db8c657246843",
    "authEmail": "sorn_cheatta.5c449ae395d35940c3024687@staff.pos-ops.local"
  },
  {
    "username": "Phon Sina",
    "normalizedKey": "phon sina",
    "slug": "phon_sina",
    "role": "user",
    "loginSalt": "a07ac73f2a2b738fcc4e7f7ce1f60157",
    "loginHash": "e09df7b9636c1ae9e0347199f63f8bf0700d92c0ba496d7a1cc7afed0f64b7dd",
    "fbSalt": "fc2054ae4d776cd20fe96ddeb7c9b777",
    "authEmail": "phon_sina.cd8d4a1a86f3a1d82d57b560@staff.pos-ops.local"
  },
  {
    "username": "Neang Ratanak",
    "normalizedKey": "neang ratanak",
    "slug": "neang_ratanak",
    "role": "user",
    "loginSalt": "a5dd47943993e00c7f979c0b9b2e84b2",
    "loginHash": "17ac65c194f1c0e7032918478bf0105b4deb9a593a5b1cfc337cf1d1f426163f",
    "fbSalt": "b7fe6302bf99f96645d460b5fb118093",
    "authEmail": "neang_ratanak.37fc20031ebbe299fe5fe3cb@staff.pos-ops.local"
  },
  {
    "username": "Horn Punleu",
    "normalizedKey": "horn punleu",
    "slug": "horn_punleu",
    "role": "user",
    "loginSalt": "2edcb220fea1f0b93a0e91d254da0627",
    "loginHash": "c9983e44595273426da5e1b74d076ce3cc497c86bc214f0fefc8daf266893a18",
    "fbSalt": "dbf9ffd6d0679249729a6b25ef7d6f02",
    "authEmail": "horn_punleu.74d910208a661bbefcbdcc0f@staff.pos-ops.local"
  },
  {
    "username": "Nhan Sreynoch",
    "normalizedKey": "nhan sreynoch",
    "slug": "nhan_sreynoch",
    "role": "user",
    "loginSalt": "d0d800af010fc4193e306e6aa15b32a7",
    "loginHash": "2ba4e33b53c8e1ae8aa5c3bdf71023fd00ea9fe4679278de1b27f4765f91c288",
    "fbSalt": "a584f4cb1f469c77589396ed984a735a",
    "authEmail": "nhan_sreynoch.179b165622c83cb2c0d8727e@staff.pos-ops.local"
  },
  {
    "username": "MAM MANITH",
    "normalizedKey": "mam manith",
    "slug": "mam_manith",
    "role": "user",
    "loginSalt": "4e68ba49a7846b28c9adcae5d7ef5d5f",
    "loginHash": "0e4f6e9afe88d0c41069dcc42bed8ea93c66dae88506cf222acaa42c61e292e0",
    "fbSalt": "d3f0d1c70151f7a1f83abeac0af65d39",
    "authEmail": "mam_manith.8f00d75c765acab166ab78b0@staff.pos-ops.local"
  },
  {
    "username": "BIEN VERAK",
    "normalizedKey": "bien verak",
    "slug": "bien_verak",
    "role": "user",
    "loginSalt": "29bc5f6be3fe396491ba1bd4e0fee4de",
    "loginHash": "d0a744d88d5b77b79f026d7ad73e9071c50119232985492cc82a693395a6e55e",
    "fbSalt": "b66f248dabe777645d5faee62ae69578",
    "authEmail": "bien_verak.b72dbbfef4c3930439c034b1@staff.pos-ops.local"
  },
  {
    "username": "SENG MENGHOR",
    "normalizedKey": "seng menghor",
    "slug": "seng_menghor",
    "role": "user",
    "loginSalt": "18386920c20fead62f97d65974234dd7",
    "loginHash": "02dd26a9f54ed23c0437537937ce7dc288440492d0f619f00e60b03abd452542",
    "fbSalt": "4d838653fd0c9e0c6b5da8c72d119c48",
    "authEmail": "seng_menghor.06e1ed1493658386caa355c4@staff.pos-ops.local"
  },
  {
    "username": "RIN SOPHANARA",
    "normalizedKey": "rin sophanara",
    "slug": "rin_sophanara",
    "role": "user",
    "loginSalt": "dd5c3e660f2fdb99d9ad2ba81ad8f256",
    "loginHash": "e7bc8952fdccdc8b41b9b7b10bdb8c1cb8affca2054e995ca8660532d3383ce2",
    "fbSalt": "1482f69d9486a5970de3596581fd37f3",
    "authEmail": "rin_sophanara.aeefca8f69b8c7bc3dc61ccf@staff.pos-ops.local"
  },
  {
    "username": "Sarorng.Hen",
    "normalizedKey": "sarorng hen",
    "slug": "sarorng_hen",
    "role": "user",
    "loginSalt": "093c8d0d888727e3fd78a69b58cc1ebb",
    "loginHash": "497398d3c8311e7bdf827acb598173f1f4c2dd93568d594ef086dbe75ecde870",
    "fbSalt": "241ca767c4e15eb75cba4f6192beb683",
    "authEmail": "sarorng_hen.d5239f0f60143ebf62a5ef06@staff.pos-ops.local"
  },
  {
    "username": "VATH Vannak",
    "normalizedKey": "vath vannak",
    "slug": "vath_vannak",
    "role": "user",
    "loginSalt": "b563579a831156638d6fb37059521a5a",
    "loginHash": "9c4555eff3734e76786f316c3556f3176b5be029e2d8042ef2d97f7e52b53487",
    "fbSalt": "19eb5e7177a134698bda8487eae61b6f",
    "authEmail": "vath_vannak.d2934dfce42cfdd58a986c8b@staff.pos-ops.local"
  },
  {
    "username": "SARA Thavreak",
    "normalizedKey": "sara thavreak",
    "slug": "sara_thavreak",
    "role": "user",
    "loginSalt": "c8d55c72a42c2e047b42b3ab95992fee",
    "loginHash": "f63f8b7e7ff74ed567d0b3f9382d0cf40d1ff7e9e255e4b9ac152953bbaa4fe4",
    "fbSalt": "1110ab43b200bc81ce716d80d9039b30",
    "authEmail": "sara_thavreak.1180c88e9c9df2c7d0116672@staff.pos-ops.local"
  },
  {
    "username": "HEANG thealykheang",
    "normalizedKey": "heang thealykheang",
    "slug": "heang_thealykheang",
    "role": "user",
    "loginSalt": "0c4cba34da7dfb86df72ac79dca0c4f6",
    "loginHash": "fee0e90e642b6688973a7605c0d1cb6561ffe9dbffc45c09fb00e5d189631af0",
    "fbSalt": "b2ffb039ad469e626b23c428fd5521c9",
    "authEmail": "heang_thealykheang.229c460f4a07c97b1e78bf2e@staff.pos-ops.local"
  },
  {
    "username": "CHHUCH CHEURN",
    "normalizedKey": "chhuch cheurn",
    "slug": "chhuch_cheurn",
    "role": "user",
    "loginSalt": "f4ac7894064e6ebae1df110e875033e0",
    "loginHash": "ca78733880cfb639a19c07c65d45a1d8fae538f9ac0f8f1658b831b6b5cec594",
    "fbSalt": "b97df8c5086b639eb3d3f6b23b980d19",
    "authEmail": "chhuch_cheurn.bed222ae4bd9258ee559eaf8@staff.pos-ops.local"
  },
  {
    "username": "HOUT CHAMRONG",
    "normalizedKey": "hout chamrong",
    "slug": "hout_chamrong",
    "role": "user",
    "loginSalt": "12fb3c1a814b08a88a2478e752fa4d24",
    "loginHash": "aeead4c7baeeeecfeb56ba09f93fd23e13d93c27443f2e1b2db1e71315546774",
    "fbSalt": "505a01ca7740d43c5fc8d820eea5e5a4",
    "authEmail": "hout_chamrong.02e54f4eb5b5d60b5be1be7c@staff.pos-ops.local"
  },
  {
    "username": "PICH SOKHEANG",
    "normalizedKey": "pich sokheang",
    "slug": "pich_sokheang",
    "role": "user",
    "loginSalt": "66d1c9534aa6bb0e95e3780618f04aec",
    "loginHash": "b1eef6027756f9a8b1c6ed9858e2d3209dfb12333603752c78be4ad2f471afac",
    "fbSalt": "6b2e7ec3da2aa4decf4604b503d9d7ff",
    "authEmail": "pich_sokheang.012dbbc5078dd08d9b12985e@staff.pos-ops.local"
  }
];

export const STAFF_ACCOUNT_BY_KEY: ReadonlyMap<string, StaffAccountRecord> = new Map(
  STAFF_ACCOUNTS.map((account) => [account.normalizedKey, account])
);
