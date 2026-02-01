const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('setup-tickets')
        .setDescription('Despliega un panel de soporte configurable')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addStringOption(o => o.setName('titulo').setDescription('Título del panel').setRequired(true))
        .addStringOption(o => o.setName('descripcion').setDescription('Texto del panel').setRequired(true))
        .addStringOption(o => o.setName('botones').setDescription('Botones (ej: Bug, Report, Help)').setRequired(true))
        .addStringOption(o => o.setName('idioma').setDescription('Idioma base').setRequired(true)
            .addChoices({ name: 'Español', value: 'ESP' }, { name: 'English', value: 'ING' }))
        .addChannelOption(o => o.setName('canal').setDescription('Donde enviar el panel').addChannelTypes(ChannelType.GuildText).setRequired(true)),

    async execute(interaction, { CONFIG }) {
        const titulo = interaction.options.getString('titulo');
        const desc = interaction.options.getString('descripcion');
        const botones = interaction.options.getString('botones').split(',').map(b => b.trim());
        const lang = interaction.options.getString('idioma');
        const canal = interaction.options.getChannel('canal');

        const embed = new EmbedBuilder()
            .setTitle(`🎫 ${titulo}`)
            .setDescription(desc)
            .setColor(CONFIG.COLORS.PRIMARY)
            .setFooter({ text: `System Language: ${lang}` });

        const row = new ActionRowBuilder();
        botones.forEach((nombre, i) => {
            const customId = `tkt_${lang}_${nombre.toLowerCase().replace(/\s+/g, '_')}`;
            const styles = [ButtonStyle.Primary, ButtonStyle.Success, ButtonStyle.Danger, ButtonStyle.Secondary];
            row.addComponents(new ButtonBuilder().setCustomId(customId).setLabel(nombre).setStyle(styles[i % 4]));
        });

        await canal.send({ embeds: [embed], components: [row] });
        return interaction.reply({ content: '✅ Panel de tickets desplegado.', ephemeral: true });
    },

    async handleInteraction(interaction, { CONFIG, saveConfig }) {
        if (!interaction.isButton()) return;

        if (interaction.customId === 'close_tkt') {
            await interaction.reply({ content: '🔒 Cerrando en 5 segundos...' });
            return setTimeout(() => interaction.channel.delete().catch(() => {}), 5000);
        }

        if (interaction.customId.startsWith('tkt_')) {
            await interaction.deferReply({ ephemeral: true });
            
            const [ , lang, category] = interaction.customId.split('_');
            const isEng = lang === 'ING';

            if (!CONFIG.TICKET_COUNT) CONFIG.TICKET_COUNT = 0;
            CONFIG.TICKET_COUNT++;
            saveConfig();

            const channelName = `tkt-${interaction.user.username}-${category}-${CONFIG.TICKET_COUNT}-${lang.toLowerCase()}`;
            
            const perms = [
                { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
                { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] }
            ];

            if (CONFIG.STAFF_ROLES) {
                CONFIG.STAFF_ROLES.forEach(r => perms.push({ id: r, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] }));
            }

            const channel = await interaction.guild.channels.create({
                name: channelName,
                type: ChannelType.GuildText,
                permissionOverwrites: perms
            });

            const welcome = new EmbedBuilder()
                .setTitle(isEng ? 'Support Session' : 'Sesión de Soporte')
                .setDescription(isEng ? `Hello ${interaction.user}, please state your issue.` : `Hola ${interaction.user}, describe tu problema detalladamente.`)
                .addFields({ name: isEng ? 'Category' : 'Categoría', value: category.toUpperCase() })
                .setColor(CONFIG.COLORS.SUCCESS)
                .setTimestamp();

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('close_tkt').setLabel(isEng ? 'Close' : 'Cerrar').setStyle(ButtonStyle.Danger).setEmoji('🔒')
            );

            await channel.send({ content: `${interaction.user} | <@&${CONFIG.STAFF_ROLES?.[0] || ''}>`, embeds: [welcome], components: [row] });
            await interaction.editReply({ content: `✅ Ticket: ${channel}` });
        }
    }
};
