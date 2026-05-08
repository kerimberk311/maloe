require('dotenv').config();
const { Client, GatewayIntentBits, REST, Routes, PermissionFlagsBits } = require('discord.js');
const express = require('express');

// --- RENDER 7/24 AKTİF TUTMA SİSTEMİ ---
const app = express();
app.get('/', (req, res) => res.send('Bot Durumu: Aktif 🚀'));
app.listen(3000, () => console.log('Web sunucusu aktif.'));

// --- DEĞİŞKENLERİ SİSTEMDEN ÇEK ---
const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;
const YETKILI_ROL_ID = process.env.YETKILI_ROL_ID; 
const HEDEF_KISI_ID = process.env.HEDEF_KISI_ID; 

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMembers
    ]
});

const commands = [
    {
        name: 'firlat',
        description: 'Özel kişiyi sesten atar.',
        options: [{ name: 'kullanici', type: 6, description: 'Hedef kişi', required: true }]
    },
    {
        name: 'sustur',
        description: 'Özel kişiyi seste susturur.',
        options: [
            { name: 'kullanici', type: 6, description: 'Hedef kişi', required: true },
            { name: 'durum', type: 5, description: 'Susturulsun mu?', required: true }
        ]
    },
    {
        name: 'ses-kilitle',
        description: 'Özel kişinin kanallara girişini yasaklar.',
        options: [{ name: 'durum', type: 5, description: 'Kilit aktif mi?', required: true }]
    }
];

client.once('ready', async () => {
    console.log(`${client.user.tag} hazır!`);
    const rest = new REST({ version: '10' }).setToken(TOKEN);
    try {
        await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
        console.log('Komutlar yüklendi.');
    } catch (e) { console.error(e); }
});

client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    if (!interaction.member.roles.cache.has(YETKILI_ROL_ID)) {
        return interaction.reply({ content: "Yetkin yok!", ephemeral: true });
    }

    const hedefUye = interaction.options.getMember('kullanici') || interaction.guild.members.cache.get(HEDEF_KISI_ID);

    if (hedefUye.id !== HEDEF_KISI_ID) {
        return interaction.reply({ content: "Sadece belirlenen kişiye işlem yapabilirsin!", ephemeral: true });
    }

    if (interaction.commandName === 'firlat') {
        if (!hedefUye.voice.channel) return interaction.reply({ content: "Hedef seste değil.", ephemeral: true });
        await hedefUye.voice.disconnect();
        await interaction.reply({ content: "🚀 Hedef fırlatıldı!" });
    }

    if (interaction.commandName === 'sustur') {
        const durum = interaction.options.getBoolean('durum');
        if (!hedefUye.voice.channel) return interaction.reply({ content: "Hedef seste değil.", ephemeral: true });
        await hedefUye.voice.setMute(durum);
        await interaction.reply({ content: `🤐 Susturma: ${durum ? 'Açıldı' : 'Kapatıldı'}` });
    }

    if (interaction.commandName === 'ses-kilitle') {
        const kilitle = interaction.options.getBoolean('durum');
        await interaction.deferReply({ ephemeral: true });
        const kanallar = interaction.guild.channels.cache.filter(c => c.type === 2);
        
        for (const [id, kanal] of kanallar) {
            if (kilitle) await kanal.permissionOverwrites.edit(HEDEF_KISI_ID, { Connect: false });
            else await kanal.permissionOverwrites.delete(HEDEF_KISI_ID);
        }

        if (kilitle && hedefUye.voice.channel) await hedefUye.voice.disconnect();
        await interaction.editReply({ content: kilitle ? "🚫 Ses kilitlendi!" : "✅ Ses açıldı!" });
    }
});

client.login(TOKEN);