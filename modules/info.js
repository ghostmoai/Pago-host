const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('info')
        .setDescription('Comandos básicos de información')
        .addSubcommand(s => s.setName('user').setDescription('Info de un usuario').addUserOption(o => o.setName('target')))
        .addSubcommand(s => s.setName('server').setDescription('Info del servidor'))
        .addSubcommand(s => s.setName('ping').setDescription('Latencia del bot')),

    async execute(interaction, { CONFIG }) {
        const sub = interaction.options.getSubcommand();

        if (sub === 'ping') {
            return interaction.reply(`🏓 Pong! Latencia: **${interaction.client.ws.ping}ms**`);
        }

        if (sub === 'server') {
            const embed = new EmbedBuilder()
                .setTitle(interaction.guild.name)
                .addFields(
                    { name: 'Miembros', value: `${interaction.guild.memberCount}`, inline: true },
                    { name: 'Dueño', value: `<@${interaction.guild.ownerId}>`, inline: true }
                )
                .setColor(CONFIG.COLORS.PRIMARY);
            return interaction.reply({ embeds: [embed] });
        }
    }
};
